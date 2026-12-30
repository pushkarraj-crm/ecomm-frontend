'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { request, itemsOf } from '@/lib/api.mjs';
import { nextPageNumber, mergeProducts, excludeProducts } from '@/lib/feed.mjs';
import { ProductCard } from './catalog';

export default function ProductFeed({ params = '', title, pageSize = 24, empty = null, onCount = null, onProducts = null, exclude = null, homeImagePreview = false }) {
  const key = new URLSearchParams(params.toString()).toString();
  const [items, setItems] = useState([]);
  const [next, setNext] = useState(1); // page to fetch next; null = finished
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const busy = useRef(false);
  const ctrl = useRef(null);
  const sentinel = useRef(null);
  const gen = useRef(0);
  const countCb = useRef(onCount);
  countCb.current = onCount;
  const productsCb = useRef(onProducts);
  productsCb.current = onProducts;

  const load = useCallback(
    async (page, reset) => {
      if (busy.current) return;
      busy.current = true;
      const mine = gen.current;
      ctrl.current?.abort();
      ctrl.current = new AbortController();
      const { signal } = ctrl.current;
      setLoading(true);
      setError(false);
      const q = new URLSearchParams(key);
      q.set('page', String(page));
      q.set('page_size', String(pageSize));
      try {
        const data = await request('/products/?' + q, { public: true, signal });
        if (signal.aborted || mine !== gen.current) return;
        const list = itemsOf(data);
        productsCb.current?.(list);
        setItems((cur) => mergeProducts(reset ? [] : cur, list));
        if (page === 1) countCb.current?.(data?.count ?? list.length);
        setNext(nextPageNumber(data));
      } catch {
        if (signal.aborted || mine !== gen.current) return;
        setError(true);
      } finally {
        if (mine === gen.current) {
          busy.current = false;
          setLoading(false);
        }
      }
    },
    [key, pageSize],
  );

  useEffect(() => {
    gen.current += 1;
    busy.current = false;
    setItems([]);
    setNext(1);
    countCb.current?.(null);
    load(1, true);
    return () => {
      gen.current += 1;
      ctrl.current?.abort();
      busy.current = false;
    };
  }, [load]);

  useEffect(() => {
    const el = sentinel.current;
    if (!el || !next || error || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(
      ([e]) => e.isIntersecting && !busy.current && load(next, false),
      { rootMargin: '600px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [next, error, items.length, load]);

  const shown = excludeProducts(items, exclude);
  const retry = () => load(next, items.length === 0);
  // nothing left to show and nothing more to load: drop the whole section, heading included
  if (!loading && !error && !next && shown.length === 0 && empty == null) return null;

  return (
    <section className="pg-feed" aria-label={title || 'Products'}>
      {title && <h2 className="pg-feed-title">{title}</h2>}
      {!loading && !error && !next && shown.length === 0 && empty}
      <div className="pg-feed-grid">
        {shown.map((p) => (
          <ProductCard key={p.id} product={p} homeImagePreview={homeImagePreview} />
        ))}
        {loading &&
          Array.from({ length: 8 }, (_, i) => (
            <div key={`sk${i}`} className="pg-feed-sk" aria-hidden="true">
              <div className="pg-skeleton pg-feed-sk-img" />
              <div className="pg-skeleton pg-feed-sk-line" />
              <div className="pg-skeleton pg-feed-sk-line short" />
            </div>
          ))}
      </div>
      <div role="status" aria-live="polite" className="pg-feed-status">
        {loading && <span className="pg-feed-spin">Loading more products…</span>}
        {error && <span>Couldn&apos;t load more products.</span>}
        {!loading && !error && !next && shown.length > 0 && (
          <span>You&apos;ve seen it all</span>
        )}
      </div>
      {error && (
        <button type="button" className="pg-btn-outline pg-feed-btn" onClick={retry}>
          Try again
        </button>
      )}
      {next && !error && !loading && (
        <>
          <div ref={sentinel} aria-hidden="true" />
          <button
            type="button"
            className="pg-btn-outline pg-feed-btn"
            onClick={() => load(next, false)}
          >
            Load more
          </button>
        </>
      )}
    </section>
  );
}
