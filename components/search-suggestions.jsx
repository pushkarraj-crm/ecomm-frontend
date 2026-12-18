'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { request, itemsOf, money, lowestPrice } from '@/lib/api.mjs';
import { productUrl } from '@/lib/product-url.mjs';
import { categorySuggestions, categoryUrl } from '@/lib/categories.mjs';
import MarketIcon from './market-icon';
export default function SearchSuggestions({ categories = [] }) {
  const [value, setValue] = useState(''),
    [results, setResults] = useState({ query: '', items: [] }),
    [open, setOpen] = useState(false),
    [category, setCategory] = useState('');
  const pathname = usePathname(),
    router = useRouter(),
    term = value.trim();
  const categoryOptions = categorySuggestions(categories, term),
    products = results.query === term ? results.items : [];
  useEffect(() => {
    if (term.length < 2) return;
    const controller = new AbortController();
    const timer = setTimeout(
      () =>
        request(
          '/products/?search=' + encodeURIComponent(term) + '&page=1&page_size=5',
          { public: true, signal: controller.signal },
        )
          .then((data) => {
            if (!controller.signal.aborted)
              setResults({ query: term, items: itemsOf(data) });
          })
          .catch(() => {
            if (!controller.signal.aborted) setResults({ query: term, items: [] });
          }),
      300,
    );
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [term]);
  const voice = useRef(null);
  const scanInput = useRef(null);
  const input = useRef(null);
  useEffect(() => {
    const phone = window.matchMedia('(max-width: 599px)');
    const field = input.current;
    const fullHint = field.placeholder;
    const updateHint = () => { field.placeholder = phone.matches ? 'Search' : fullHint; };
    updateHint();
    phone.addEventListener('change', updateHint);
    return () => {
      phone.removeEventListener('change', updateHint);
      field.placeholder = fullHint;
    };
  }, []);
  const [message, setMessage] = useState('');
  useEffect(() => () => voice.current?.abort(), []);
  useEffect(() => {
    if (!message || message === 'Listening…') return;
    const timer = setTimeout(() => setMessage(''), 4000);
    return () => clearTimeout(timer);
  }, [message]);
  function listen() {
    const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Speech) {
      input.current.focus();
      setMessage('Use your keyboard mic or type to search');
      return;
    }
    if (voice.current) return;
    const recognition = new Speech();
    voice.current = recognition;
    recognition.lang = 'en-IN';
    recognition.onresult = (e) => {
      setValue(e.results[0][0].transcript);
      input.current.focus();
      setOpen(true);
    };
    recognition.onerror = () => setMessage('Voice unavailable. Type to search.');
    recognition.onend = () => {
      voice.current = null;
      setMessage((text) => text === 'Listening…' ? '' : text);
    };
    setMessage('Listening…');
    try {
      recognition.start();
    } catch {
      voice.current = null;
      setMessage('Voice unavailable. Type to search.');
    }
  }
  async function scan(event) {
    const file = event.target.files[0];
    if (!file) return;
    event.target.value = '';
    setMessage('');
    let bitmap;
    try {
      bitmap = await createImageBitmap(file);
      const [code] = await new window.BarcodeDetector().detect(bitmap);
      if (code?.rawValue) {
        setValue(code.rawValue);
        input.current.focus();
        setOpen(true);
        return;
      }
    } catch {
      // Allow manual entry when the browser cannot decode this format.
    } finally {
      bitmap?.close();
    }
    setMessage('Code not recognized. Type the code to search.');
  }
  function submit(event) {
    event.preventDefault();
    setMessage('');
    setOpen(false);
    const directory = /^\/(home\/categories|shop-by-categories)\/?$/.test(pathname);
    const params = new URLSearchParams();
    if (term) params.set('search', term);
    if (category && !directory && !window.matchMedia('(max-width: 1024px)').matches) params.set('category', category);
    const query = params.toString();
    router.push(
      (directory ? '/home/categories/' : '/shop/') + (query ? '?' + query : ''),
    );
  }
  return (
    <form
      className="market-search"
      role="search"
      action="/shop/"
      onSubmit={submit}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape') setOpen(false);
      }}
    >
      <select
        className="pg-search-select"
        aria-label="Search in category"
        value={category}
        onChange={(event) => setCategory(event.target.value)}
      >
        <option value="">All</option>
        {categories.map((item) => (
          <option key={item.id} value={item.id}>
            {item.name}
          </option>
        ))}
      </select>
      <input
        ref={input}
        type="search"
        name="search"
        aria-label="Search products and categories"
        aria-expanded={
          open &&
          term.length >= 2 &&
          (categoryOptions.length > 0 || products.length > 0)
        }
        aria-controls="market-main-search-suggestions"
        maxLength={100}
        autoComplete="off"
        placeholder="Try a product, category or style"
        value={value}
        onChange={(event) => {
          setMessage('');
          setValue(event.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
      />
      <button type="submit" aria-label="Search products and categories">
        <MarketIcon name="search" />
      </button>
      <button className="pg-voice" type="button" aria-label="Voice search" onClick={listen}>
        <MarketIcon name="mic" />
      </button>
      <button className="pg-scan" type="button" aria-label="Scan product code" onClick={() => {
        if ('BarcodeDetector' in window) scanInput.current.click();
        else {
          input.current.focus();
          setMessage('Scanner unavailable. Type the product code.');
        }
      }}>
        <MarketIcon name="scan" size={28} />
      </button>
      <input hidden ref={scanInput} type="file" accept="image/*" capture="environment" onChange={scan} />
      {message && <span role="status" className="pg-search-message">{message}</span>}
      {!message && open &&
        term.length >= 2 &&
        (categoryOptions.length > 0 || products.length > 0) && (
          <div
            id="market-main-search-suggestions"
            className="market-search-suggestions"
          >
            {categoryOptions.length > 0 && (
              <>
                <p>Categories</p>
                {categoryOptions.map((category) => (
                  <Link
                    key={category.id}
                    href={categoryUrl(category)}
                    onClick={() => setOpen(false)}
                  >
                    <span className="market-search-category">
                      <strong>{category.name}</strong>
                      {category.breadcrumb && <small>{category.breadcrumb}</small>}
                    </span>
                    <MarketIcon name="arrow" size={16} />
                  </Link>
                ))}
                <Link
                  className="market-search-all-categories"
                  href={'/home/categories/?search=' + encodeURIComponent(term)}
                  onClick={() => setOpen(false)}
                >
                  See all matching categories →
                </Link>
              </>
            )}
            {products.length > 0 && (
              <>
                <p>Products</p>
                {products.map((product) => (
                  <Link
                    key={product.id}
                    href={productUrl(product)}
                    onClick={() => setOpen(false)}
                  >
                    <span>{product.name}</span>
                    <small>{money(lowestPrice(product))}</small>
                  </Link>
                ))}
              </>
            )}
            <button type="submit">See all results for “{value}” →</button>
          </div>
        )}
    </form>
  );
}
