'use client';
import Link from 'next/link';
import { useEffect } from 'react';
import { productUrl } from '@/lib/product-url.mjs';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import {
  catalogQuery,
  itemsOf,
  lowestPrice,
  money,
  productImages,
} from '@/lib/api.mjs';
import { useResource, useStore } from './store-provider';
import { Empty, ErrorState, Loading, Pager } from './ui';
import MarketIcon from './market-icon';
import CategoryFilter from './category-filter';
import {
  selectedCategoryIds,
  catalogLocation,
  categoryPath,
  categoryUrl,
} from '@/lib/categories.mjs';
export function ProductCard({ product }) {
  const { wishlist, toggleWish } = useStore();
  const image = productImages(product)[0];
  const price = lowestPrice(product),
    saved = wishlist.includes(String(product.id));
  const url = productUrl(product);
  const pricedVariant =
    (product.variants || []).find(
      (v) => Number(v.price) === Number(price) && Number(v.stock) > 0,
    ) || (product.variants || []).find((v) => Number(v.price) === Number(price));
  const original = Number(pricedVariant?.original_price);
  const inStock = (product.variants || []).some((variant) => Number(variant.stock) > 0);
  return (
    <article className="store-product">
      <div className="store-product-media">
        <Link href={url} aria-label={`View ${product.name}`}>
          {image ? (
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
      </div>
      <div className="store-product-body">
        <h3>
          <Link href={url}>{product.name}</Link>
        </h3>
        <div className="store-product-price">
          <strong>{price == null ? 'Price unavailable' : money(price)}</strong>
          {price != null && original > Number(price) && (
            <>
              <del>{money(original)}</del>
              <span>{Math.round((1 - Number(price) / original) * 100)}% off</span>
            </>
          )}
        </div>
        {Number(product.review_count) > 0 && product.average_rating != null && (
          <span className="store-product-rating">
            {Number(product.average_rating).toFixed(1)} ★{' '}
            <span>({product.review_count})</span>
          </span>
        )}
        {product.seller?.store_name && (
          <p className="store-product-seller">
            Sold by{' '}
            {product.seller.id ? (
              <Link href={`/shop/?seller=${product.seller.id}`}>
                {product.seller.store_name}
              </Link>
            ) : (
              product.seller.store_name
            )}
          </p>
        )}
        <p className={`store-product-stock${inStock ? ' is-available' : ''}`}>
          {inStock ? 'In stock' : 'Out of stock'}
        </p>
        <Link className="store-product-action" href={url}>
          {inStock ? 'Choose options' : 'View product'}{' '}
          <span aria-hidden="true">→</span>
        </Link>
      </div>
    </article>
  );
}

export default function Catalog({
  home = false,
  title = 'Products for you',
  limit = 24,
  category: routeCategory = null,
}) {
  const searchParams = useSearchParams(),
    router = useRouter(),
    pathname = usePathname();
  const query = new URLSearchParams(searchParams);
  if (routeCategory && !query.has('category') && !query.has('category_ids'))
    query.set('category', String(routeCategory.id));
  const page = Math.max(1, Number(query.get('page')) || 1),
    sort = query.get('sort') || 'newest',
    search = home ? '' : query.get('search') || '';
  const params = new URLSearchParams(
    catalogQuery({
      search,
      sort: home ? 'newest' : sort,
      page: home ? 1 : page,
      pageSize: home ? limit : query.get('page_size') || 24,
    }),
  );
  if (!home)
    for (const key of [
      'category',
      'category_ids',
      'seller',
      'min_price',
      'max_price',
      'size',
      'color',
      'in_stock',
      'min_rating',
    ])
      if (query.get(key)) params.set(key, query.get(key));
  const resource = useResource('/products/?' + params, { public: true });
  const categories = useResource(home ? null : '/products/categories/', {
    public: true,
  });
  const selectedCategories = selectedCategoryIds(query);
  const categoryTree = itemsOf(categories.data);
  const selectedPath =
    selectedCategories.length === 1
      ? categoryPath(categoryTree, selectedCategories[0])
      : [];
  const queryString = query.toString();
  useEffect(() => {
    if (home || !categories.data) return;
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
  }, [home, categories.data, queryString, pathname, searchParams, router]);

  function changeCategories(ids) {
    const next = new URLSearchParams(query);
    next.delete('category');
    next.delete('category_ids');
    if (ids.length) next.set('category_ids', ids.join(','));
    next.set('page', '1');
    router.push(catalogLocation(categoryTree, next));
  }
  function change(values) {
    const next = new URLSearchParams(query);
    for (const [k, v] of Object.entries(values)) next.set(k, String(v));
    router.push(catalogLocation(categoryTree, next));
  }
  function applyFilters(e) {
    e.preventDefault();
    const next = new URLSearchParams();
    for (const [key, value] of new FormData(e.currentTarget))
      if (String(value).trim()) next.set(key, String(value));
    next.set('page', '1');
    router.push(catalogLocation(categoryTree, next));
  }
  return (
    <section className={`market-catalog ${home ? 'is-home' : ''}`}>
      <div className="container">
        {!home && selectedPath.length > 0 && (
          <nav className="market-category-breadcrumb" aria-label="Category breadcrumb">
            <Link href="/">Home</Link>
            <span aria-hidden="true">/</span>
            {selectedPath.map((category, index) => (
              <span key={category.id}>
                <Link
                  href={categoryUrl(category)}
                  aria-current={index === selectedPath.length - 1 ? 'page' : undefined}
                >
                  {category.name}
                </Link>
                {index < selectedPath.length - 1 && <span aria-hidden="true"> / </span>}
              </span>
            ))}
          </nav>
        )}
        <div className="market-section-heading">
          <h2>
            {home
              ? title
              : search
                ? `Results for “${search}”`
                : selectedPath.at(-1)?.name ||
                  routeCategory?.name ||
                  'Products for you'}
          </h2>
          {!home && (
            <label className="market-sort">
              Sort by:{' '}
              <select
                aria-label="Sort products"
                value={sort}
                onChange={(e) => change({ sort: e.target.value, page: 1 })}
              >
                {[
                  ['newest', 'Newest arrivals'],
                  ['price_asc', 'Price: low to high'],
                  ['price_desc', 'Price: high to low'],
                  ['name_asc', 'Name: A to Z'],
                  ['name_desc', 'Name: Z to A'],
                ].map(([v, t]) => (
                  <option key={v} value={v}>
                    {t}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
        <div className={home ? '' : 'market-catalog-layout'}>
          {!home && (
            <aside className="market-filter-panel">
              <div className="market-filter-heading">
                <h3>Filters</h3>
                <Link href="/shop/">Clear all</Link>
              </div>
              <p>
                {resource.data
                  ? `${resource.data.count ?? itemsOf(resource.data).length} products`
                  : 'Find your next favourite'}
              </p>
              <form key={query.toString()} onSubmit={applyFilters}>
                <input type="hidden" name="search" value={search} />
                <input type="hidden" name="sort" value={sort} />
                {query.get('seller') && (
                  <input type="hidden" name="seller" value={query.get('seller')} />
                )}
                {selectedCategories.length > 0 && (
                  <input
                    type="hidden"
                    name="category_ids"
                    value={selectedCategories.join(',')}
                  />
                )}
                <CategoryFilter
                  categories={itemsOf(categories.data)}
                  selected={selectedCategories}
                  onChange={changeCategories}
                  loading={categories.loading}
                  error={categories.error}
                  retry={categories.reload}
                />
                <fieldset>
                  <legend>Price</legend>
                  <div className="market-price-range">
                    <input
                      name="min_price"
                      type="number"
                      min="0"
                      step="0.01"
                      aria-label="Minimum price"
                      placeholder="Min ₹"
                      defaultValue={query.get('min_price') || ''}
                    />
                    <span>–</span>
                    <input
                      name="max_price"
                      type="number"
                      min="0"
                      step="0.01"
                      aria-label="Maximum price"
                      placeholder="Max ₹"
                      defaultValue={query.get('max_price') || ''}
                    />
                  </div>
                </fieldset>
                <label>
                  Size
                  <input
                    name="size"
                    maxLength={50}
                    placeholder="e.g. M, L, Free size"
                    defaultValue={query.get('size') || ''}
                  />
                </label>
                <label>
                  Color
                  <input
                    name="color"
                    maxLength={50}
                    placeholder="e.g. Blue"
                    defaultValue={query.get('color') || ''}
                  />
                </label>
                <label>
                  Customer rating
                  <select
                    name="min_rating"
                    defaultValue={query.get('min_rating') || ''}
                  >
                    <option value="">All ratings</option>
                    {[4, 3, 2, 1].map((r) => (
                      <option key={r} value={r}>
                        {r} stars & above
                      </option>
                    ))}
                  </select>
                </label>
                <label className="market-stock-check">
                  <input
                    name="in_stock"
                    type="checkbox"
                    value="true"
                    defaultChecked={query.get('in_stock') === 'true'}
                  />
                  In stock only
                </label>
                <button className="market-shop-button" type="submit">
                  Apply filters
                </button>
              </form>
            </aside>
          )}
          <div className="market-catalog-results">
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
            {!home && resource.data && (
              <Pager
                page={page}
                previous={resource.data.previous}
                next={resource.data.next}
                change={(page) => change({ page })}
              />
            )}
          </div>
        </div>
        {home && (
          <div className="text-center mt--32">
            <Link className="market-outline-button" href="/shop/">
              Explore all products →
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
export { default as Categories } from './category-directory';
