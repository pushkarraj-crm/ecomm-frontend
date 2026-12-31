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
  const { data, error, loading, reload } = useResource(
    `/products/${encodeURIComponent(product.id)}/seller-summary/`,
    { public: true },
  );
  const shop = `/shop/?seller=${encodeURIComponent(seller.id)}`;
  const rating = data?.review_count > 0 ? Number(data.rating).toFixed(1) : null;
  const since = data?.joined_on ? monthYear.format(new Date(data.joined_on)) : null;
  return (
    <Sheet className="pg-seller-sheet" title="Seller information" onClose={onClose}>
      <header className="pg-seller-sheet-identity">
        <span><MarketIcon name="store" size={21} /></span>
        <div>
          <h2>{data?.store_name || seller.store_name}</h2>
          {since && <p>On Prigamart since {since}</p>}
        </div>
      </header>
      {loading && <p role="status">Loading seller details…</p>}
      {error && (
        <div className="pg-seller-sheet-error" role="status">
          <p>Seller stats are temporarily unavailable.</p>
          <button type="button" onClick={reload}>Try again</button>
        </div>
      )}
      {data && (
        <>
          <dl className="pg-seller-metrics">
            <div><dt>Seller rating</dt><dd>{rating ? `${rating} ★` : '—'}</dd></div>
            <div><dt>Items delivered</dt><dd>{count.format(data.delivered_units)}</dd></div>
            <div><dt>Active listings</dt><dd>{count.format(data.active_listings)}</dd></div>
          </dl>
          <section className="pg-seller-sheet-ratings" aria-label="Ratings">
            <h3>Product ratings</h3>
            <p>{rating ? `Average across ${count.format(data.review_count)} product ratings` : 'No product ratings yet'}</p>
          </section>
        </>
      )}
      <div className="pg-seller-sheet-actions">
        <Link className="pg-btn-primary" href={shop}>Visit seller shop</Link>
        {product.category && (
          <Link className="pg-btn-outline" href={categoryUrl({ id: product.category, slug: product.category_slug })}>
            Browse this category
          </Link>
        )}
      </div>
    </Sheet>
  );
}
