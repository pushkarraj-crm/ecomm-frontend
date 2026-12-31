'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { productUrl } from '@/lib/product-url.mjs';
import { discountPercent } from '@/lib/pricing.mjs';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import {
  catalogQuery,
  itemsOf,
  lowestPrice,
  money,
  productImages,
} from '@/lib/api.mjs';
import { useResource, useStore } from './store-provider';
import { Empty, ErrorState, Loading } from './ui';
import MarketIcon from './market-icon';
import ProductFeed from './product-feed';
import ListingFilters, { Sheet } from './listing-filters';
import { RELEVANCE, SORTS, appliedFilters, removeFilter } from '@/lib/listing-query.mjs';
import {
  orderedCategories,
  selectedCategoryIds,
  catalogLocation,
  categoryPath,
  categoryUrl,
} from '@/lib/categories.mjs';
import { cardChoice } from '@/lib/card-variants.mjs';
import { useAddToCart } from './add-to-cart';
import { observeView } from '@/lib/product-stats.mjs';
function ProductPhoto({ image, preview, name }) {
  const [hovered, setHovered] = useState(false);
  const [previewReady, setPreviewReady] = useState(false);

  function startPreview(event) {
    if (preview && event.pointerType === 'mouse') setHovered(true);
  }

  function stopPreview() {
    setHovered(false);
    setPreviewReady(false);
  }

  return (
    <span
      className="store-product-photo"
      onPointerEnter={preview ? startPreview : undefined}
      onPointerLeave={preview ? stopPreview : undefined}
      onPointerCancel={preview ? stopPreview : undefined}
    >
      <img src={image} alt={name} loading="lazy" decoding="async" width="340" height="340" />
      {hovered && (
        <img
          className={`store-product-preview${previewReady ? ' is-ready' : ''}`}
          src={preview}
          alt=""
          aria-hidden="true"
          width="340"
          height="340"
          onLoad={() => setPreviewReady(true)}
        />
      )}
    </span>
  );
}

export function ProductCard({ product, homeImagePreview = false }) {
  const { wishlist, toggleWish, session, cart, guestCart } = useStore();
  const { addToCart, busy } = useAddToCart();
  const cartItems = session && !session.seller ? cart?.items : guestCart;
  const inCart = !session?.seller && Boolean(cartItems?.some(
    (item) => String(item.product_id) === String(product.id) && Number(item.quantity) > 0,
  ));
  // buyNow flag of the action waiting for a variant choice; null = chooser closed
  const [pending, setPending] = useState(null);
  const choice = cardChoice(product);
  function start(buyNow) {
    if (choice.kind === 'single') addToCart({ product, variant: choice.variant, buyNow });
    else if (choice.kind === 'choose') setPending(buyNow);
  }
  const [image, secondImage] = productImages(product);
  const price = lowestPrice(product),
    saved = wishlist.includes(String(product.id));
  const url = productUrl(product);
  const pricedVariant =
    (product.variants || []).find(
      (v) => Number(v.price) === Number(price) && Number(v.stock) > 0,
    ) || (product.variants || []).find((v) => Number(v.price) === Number(price));
  const original = Number(pricedVariant?.original_price);
  const off = discountPercent(price, original);
  const reviews = Number(product.review_count) || 0;
  const rating = reviews > 0 && product.average_rating != null
    ? Number(product.average_rating).toLocaleString('en-IN', { maximumFractionDigits: 1 })
    : 'New';
  const card = useRef(null);
  useEffect(() => observeView(card.current, product.id), [product.id]);
  return (
    <article ref={card} className={`store-product${pending != null ? ' is-choosing' : ''}`}>
      <div className="store-product-media">
        <Link href={url} aria-label={`View ${product.name}`}>
          {image && homeImagePreview ? (
            <ProductPhoto key={image} image={image} preview={secondImage} name={product.name} />
          ) : image ? (
            <img
              src={image}
              alt={product.name}
              loading="lazy"
              decoding="async"
              width="340"
              height="340"
            />
          ) : (
            <span className="next-image-placeholder">Image unavailable</span>
          )}
        </Link>
        {off > 0 && <span className="store-product-off">−{off}%</span>}
        <span
          className="store-product-rating"
          role="img"
          aria-label={reviews ? `${rating} out of 5, ${reviews} reviews` : 'No reviews yet'}
        >
          {rating}
          <span aria-hidden="true">★</span>
          <span>({reviews.toLocaleString('en-IN')})</span>
        </span>
        <button
          type="button"
          className="store-product-wish"
          aria-label={
            saved
              ? `Remove ${product.name} from wishlist`
              : `Save ${product.name} to wishlist`
          }
          aria-pressed={saved}
          onClick={() => toggleWish(product.id)}
        >
          <MarketIcon name="heart" size={20} />
        </button>
        {inCart ? (
          <Link href="/cart/" className="store-product-cart-icon is-in-cart"
            aria-label={`${product.name} is in your cart. View cart`}>
            <MarketIcon name="check" size={20} />
          </Link>
        ) : (choice.kind === 'single' || choice.kind === 'choose') && (
          <button type="button" className="store-product-cart-icon"
            disabled={busy} onClick={() => start(false)}
            aria-label={`Add ${product.name} to cart`}>
            <MarketIcon name="plus" size={20} />
          </button>
        )}
      </div>
      <div className="store-product-body">
        <h3>
          <Link href={url}>{product.name}</Link>
        </h3>
        <div className="store-product-price">
          <strong>{price == null ? 'Price unavailable' : money(price)}</strong>
          {off > 0 && <del>{money(original)}</del>}
        </div>
        {Number(product.prepaid_discount) > 0 && (
          <span className="store-product-prepaid">
            Extra {money(product.prepaid_discount)} off on online payment
          </span>
        )}
        {choice.kind === 'away' ? (
          <span className="store-product-oos" aria-disabled="true">
            {choice.text}
          </span>
        ) : choice.kind === 'none' ? (
          <span className="store-product-oos" aria-disabled="true">
            Out of stock
          </span>
        ) : (
          <div className="store-product-buy">
            <button
              type="button"
              className="pg-btn-primary"
              disabled={busy}
              aria-label={`Buy ${product.name} now`}
              onClick={() => start(true)}
            >
              Buy now
            </button>
          </div>
        )}
      </div>
      {pending != null && choice.kind === 'choose' && (
        <Sheet
          className="pg-choose"
          title="Choose an option"
          label={`Choose an option for ${product.name}`}
          lockScroll={!window.matchMedia('(min-width: 768px)').matches /* desktop popover keeps page scroll */}
          onClose={() => setPending(null)}
        >
          <div className="pg-choose-list">
            {choice.options.map(({ variant, label, disabled }) => (
              <button
                type="button"
                key={variant.id}
                disabled={disabled}
                onClick={() => {
                  setPending(null);
                  addToCart({ product, variant, buyNow: pending });
                }}
              >
                <span>{label}</span>
                <small>{disabled ? 'Out of stock' : money(variant.price)}</small>
              </button>
            ))}
          </div>
        </Sheet>
      )}
    </article>
  );
}

const FILTER_KEYS = [
  'category',
  'category_ids',
  'seller',
  'min_price',
  'max_price',
  'size',
  'color',
  'in_stock',
  'min_rating',
];

function HomeCatalog({ title, limit }) {
  const resource = useResource(
    '/products/?' + catalogQuery({ pageSize: limit }),
    { public: true },
  );
  return (
    <section className="market-catalog is-home">
      <div className="container">
        <div className="market-section-heading">
          <h2>{title}</h2>
        </div>
        {resource.loading ? (
          <Loading text="Loading products…" />
        ) : resource.error ? (
          <ErrorState error={resource.error} retry={resource.reload} />
        ) : !itemsOf(resource.data).length ? (
          <Empty title="No products found">
            <p>Try another search or adjust your filters.</p>
          </Empty>
        ) : (
          <div className="market-product-grid">
            {itemsOf(resource.data).map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
        <div className="text-center mt--32">
          <Link className="market-outline-button" href="/shop/">
            Explore all products →
          </Link>
        </div>
      </div>
    </section>
  );
}

function Listing({ routeCategory }) {
  const searchParams = useSearchParams(),
    router = useRouter(),
    pathname = usePathname();
  const [count, setCount] = useState(null);
  const [sheet, setSheet] = useState(null); // 'sort' | 'filter' | null
  const [phone, setPhone] = useState(false);
  const base = useRef('');
  const [draft, setDraft] = useState(null); // phone filter-sheet selection, applied on close
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const sync = () => {
      setPhone(mq.matches);
      if (!mq.matches) setSheet(null);
    };
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);
  const query = new URLSearchParams(searchParams);
  if (routeCategory && !query.has('category') && !query.has('category_ids'))
    query.set('category', String(routeCategory.id));
  const sort = SORTS.some((s) => s.value === query.get('sort')) ? query.get('sort') : RELEVANCE,
    search = query.get('search') || '';
  const feedParams = new URLSearchParams(sort ? { sort } : {});
  if (search.trim()) feedParams.set('search', search.trim().slice(0, 100));
  for (const key of FILTER_KEYS) if (query.get(key)) feedParams.set(key, query.get(key));
  const categories = useResource('/products/categories/', { public: true });
  const categoryTree = itemsOf(categories.data);
  const [productCategoryNames, setProductCategoryNames] = useState({});

  function rememberProductCategories(products) {
    const names = Object.fromEntries(
      products
        .filter(
          (product) =>
            product.category != null &&
            typeof product.category_name === 'string' &&
            product.category_name.trim(),
        )
        .map((product) => [product.category, product.category_name.trim()]),
    );
    setProductCategoryNames((previous) =>
      Object.entries(names).some(([id, name]) => previous[id] !== name)
        ? { ...previous, ...names }
        : previous,
    );
  }

  function categoryName(id) {
    return (
      categoryPath(categoryTree, id).at(-1)?.name ||
      (String(routeCategory?.id) === id ? routeCategory.name : productCategoryNames[id])
    );
  }
  const selected = selectedCategoryIds(query);
  const selectedPath = selected.length === 1 ? categoryPath(categoryTree, selected[0]) : [];
  const current = selectedPath.at(-1) || (selected.length ? null : routeCategory);
  const queryString = query.toString();
  // While the phone filter sheet is open, don't navigate away (it would remount and close the sheet).
  const hold = phone && sheet === 'filter';
  useEffect(() => {
    if (!categories.data || hold) return;
    const destination = catalogLocation(
      itemsOf(categories.data),
      new URLSearchParams(queryString),
    );
    if (
      destination.startsWith('/category/') &&
      (pathname.replace(/\/$/, '') !== destination.split('?')[0].replace(/\/$/, '') ||
        searchParams.has('category') ||
        searchParams.has('category_ids'))
    ) {
      router.replace(destination, { scroll: false });
    }
  }, [categories.data, hold, queryString, pathname, searchParams, router]);

  // Phone sheet: edits stay local (any URL change to /shop/?category_ids=<one> would be
  // redirected server-side and remount the page); they are pushed when the sheet closes.
  const go = (next) => {
    if (hold) return setDraft(next.toString());
    router.push(catalogLocation(categoryTree, next), { scroll: false });
  };
  function openFilter() {
    base.current = query.toString();
    setDraft(base.current);
    setSheet('filter');
  }
  function closeFilter() {
    const d = draft;
    setSheet(null);
    setDraft(null);
    // Skip if the URL moved (Back/external) while the sheet was open: the draft is stale.
    if (d != null && d !== base.current && query.toString() === base.current)
      router.push(catalogLocation(categoryTree, new URLSearchParams(d)), { scroll: false });
  }
  const sheetQuery = hold && draft != null ? new URLSearchParams(draft) : query;
  function clearAll() {
    const next = new URLSearchParams();
    if (search) next.set('search', search);
    if (query.get('sort')) next.set('sort', query.get('sort'));
    go(next);
  }
  function setSort(value) {
    const next = new URLSearchParams(query);
    if (value) next.set('sort', value);
    else next.delete('sort');
    next.delete('page');
    go(next);
    setSheet(null);
  }
  const chips = appliedFilters(sheetQuery, categoryName);
  const selectedNames = new Set(selected.map(categoryName));
  const resolvedTitle =
    selectedNames.size === 1 ? selectedNames.values().next().value : null;
  const categoryTitle =
    current?.name ||
    resolvedTitle ||
    (selected.length > 1 ? 'Selected categories' : selected.length ? 'Selected category' : 'All products');
  const picks = current
    ? current.children?.length
      ? current.children
      : (selectedPath.at(-2)?.children ?? [])
    : orderedCategories(categoryTree);
  const title = search
    ? `Results for “${search}”`
    : categoryTitle;
  const filters = (
    <ListingFilters query={sheetQuery} categories={categories} onChange={go} />
  );
  const empty = (
    <div className="pg-empty">
      <p>No products match these filters</p>
      <button type="button" className="pg-btn-outline" onClick={clearAll}>
        Clear filters
      </button>
    </div>
  );
  return (
    <section className="market-catalog pg-listing">
      <div className="container">
        <nav className="pg-crumbs" aria-label="Breadcrumb">
          <Link href="/">Home</Link>
          {selectedPath.length > 0 ? (
            selectedPath.map((c, i) => (
              <span key={c.id}>
                <i aria-hidden="true">›</i>
                {i < selectedPath.length - 1 ? (
                  <Link href={categoryUrl(c)}>{c.name}</Link>
                ) : (
                  <b aria-current="page">{c.name}</b>
                )}
              </span>
            ))
          ) : (
            <span>
              <i aria-hidden="true">›</i>
              <b aria-current="page">{categoryTitle}</b>
            </span>
          )}
        </nav>
        <div className="pg-plp">
          {!phone && (
            <aside className="pg-filters" aria-label="Filters">
              <div className="pg-fhead">
                <b>Filters</b>
                {chips.length > 0 && (
                  <button type="button" onClick={clearAll}>
                    Clear all
                  </button>
                )}
              </div>
              {filters}
            </aside>
          )}
          <div className="pg-plpmain">
            <h1 className="pg-plphead">
              {title}
              {count != null && (
                <small>
                  {count.toLocaleString('en-IN')} {count === 1 ? 'product' : 'products'}
                </small>
              )}
            </h1>
            {picks.length > 0 && (
              <div className="pg-bubbles">
                {picks.map((c) => (
                  <Link key={c.id} href={categoryUrl(c)} className="pg-chip">
                    {c.name}
                  </Link>
                ))}
              </div>
            )}
            <div className="pg-sortbar" role="group" aria-label="Sort products">
              <b>Sort by</b>
              {SORTS.map((s) => (
                <button
                  key={s.value}
                  type="button"
                  aria-pressed={sort === s.value}
                  className={sort === s.value ? 'on' : ''}
                  onClick={() => setSort(s.value)}
                >
                  {s.label}
                </button>
              ))}
            </div>
            <div className="pg-mbar">
              <button type="button" aria-haspopup="dialog" onClick={() => setSheet('sort')}>
                ⇅ Sort
              </button>
              <button type="button" aria-haspopup="dialog" onClick={openFilter}>
                ⚙ Filter{chips.length > 0 && <i>{chips.length}</i>}
              </button>
            </div>
            {chips.length > 0 && (
              <div className="pg-applied">
                {chips.map((f) => (
                  <button
                    key={f.key + f.value}
                    type="button"
                    className="pg-applied-chip"
                    aria-label={`Remove filter ${f.label}`}
                    onClick={() => go(removeFilter(query, f.key, f.value))}
                  >
                    {f.label}
                  </button>
                ))}
                <button type="button" className="pg-applied-clear" onClick={clearAll}>
                  Clear all
                </button>
              </div>
            )}
            <ProductFeed
              params={feedParams}
              onCount={setCount}
              onProducts={rememberProductCategories}
              empty={empty}
            />
          </div>
        </div>
      </div>
      {phone && sheet === 'sort' && (
        <Sheet title="Sort by" onClose={() => setSheet(null)}>
          {SORTS.map((s) => (
            <label key={s.value} className="pg-rad">
              <input
                type="radio"
                name="pg-sort"
                checked={sort === s.value}
                onChange={() => setSort(s.value)}
              />
              <span aria-hidden="true" />
              {s.label}
            </label>
          ))}
        </Sheet>
      )}
      {phone && sheet === 'filter' && (
        <Sheet
          title="Filters"
          onClose={closeFilter}
          footer={
            <>
              {chips.length > 0 && (
                <button type="button" className="pg-btn-outline" onClick={clearAll}>
                  Clear all
                </button>
              )}
              <button type="button" className="pg-btn-primary" onClick={closeFilter}>
                Show results
              </button>
            </>
          }
        >
          {filters}
        </Sheet>
      )}
    </section>
  );
}

export default function Catalog({
  home = false,
  title = 'Products for you',
  limit = 24,
  category: routeCategory = null,
}) {
  return home ? (
    <HomeCatalog title={title} limit={limit} />
  ) : (
    <Listing routeCategory={routeCategory} />
  );
}
export { default as Categories } from './category-directory';
