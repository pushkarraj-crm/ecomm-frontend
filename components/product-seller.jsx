'use client';

import Link from 'next/link';
import { categoryUrl } from '@/lib/categories.mjs';
import { Sheet } from './listing-filters';
import MarketIcon from './market-icon';
import { useResource } from './store-provider';

const count = new Intl.NumberFormat('en-IN');
const monthYear = new Intl.DateTimeFormat('en-IN', { month: 'short', year: 'numeric', timeZone: 'UTC' });

export default function ProductSeller({ product, onClose }) {
  const seller = product.seller;
  const about = seller.about?.trim();
  const { data, error, loading, reload } = useResource(
    `/products/${encodeURIComponent(product.id)}/seller-summary/`,
    { public: true },
  );
  const useCatalog = error?.status === 404;
  const catalog = useResource(
    useCatalog ? `/products/?seller=${encodeURIComponent(seller.id)}&page=1&page_size=1` : null,
    { public: true },
  );
  const shop = `/shop/?seller=${encodeURIComponent(seller.id)}`;
  const rating = data?.review_count > 0 ? Number(data.rating).toFixed(1) : null;
  const since = data?.joined_on ? monthYear.format(new Date(data.joined_on)) : null;
  const listingCount = data?.active_listings ?? catalog.data?.count;
  const productRating = Number(product.review_count) > 0 && product.average_rating != null
    ? Number(product.average_rating).toFixed(1)
    : null;
  return (
    <Sheet className="pg-seller-sheet" title="Seller information" onClose={onClose}>
      <header className="pg-seller-sheet-identity">
        <span><MarketIcon name="store" size={21} /></span>
        <div>
          <h2>{data?.store_name || seller.store_name}</h2>
          {since && <p>On Prigamart since {since}</p>}
        </div>
      </header>
      {about && (
        <section className="pg-seller-about">
          <h3>About the seller</h3>
          <p>{about}</p>
        </section>
      )}
      {loading && <p role="status">Loading seller details…</p>}
      {error && !useCatalog && (
        <div className="pg-seller-sheet-error" role="status">
          <p>Seller stats are temporarily unavailable.</p>
          <button type="button" onClick={reload}>Try again</button>
        </div>
      )}
      {(data || useCatalog) && (
        <>
          <dl className="pg-seller-metrics">
            {data && <div><dt>Seller rating</dt><dd>{rating ? `${rating} ★` : '—'}</dd></div>}
            {data && <div><dt>Items delivered</dt><dd>{count.format(data.delivered_units)}</dd></div>}
            {listingCount != null && <div><dt>Active listings</dt><dd>{count.format(listingCount)}</dd></div>}
            {useCatalog && <div><dt>This product</dt><dd>{productRating ? `${productRating} ★` : '—'}</dd></div>}
          </dl>
          <section className="pg-seller-sheet-ratings" aria-label="Ratings">
            <h3>{useCatalog ? 'Ratings for this product' : 'Product ratings'}</h3>
            <p>{data && rating
              ? `Average across ${count.format(data.review_count)} product ratings`
              : useCatalog && productRating
                ? `${count.format(product.review_count)} ratings`
                : 'No product ratings yet'}</p>
          </section>
        </>
      )}
      <div className="pg-seller-sheet-actions">
        <Link className="pg-btn-primary" href={shop}>View Digital Shop</Link>
        {product.category && (
          <Link className="pg-btn-outline" href={categoryUrl({ id: product.category, slug: product.category_slug })}>
            Browse this category
          </Link>
        )}
      </div>
    </Sheet>
  );
}
