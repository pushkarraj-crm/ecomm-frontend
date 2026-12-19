'use client';
import { ReviewMedia } from './review-media';
import Link from 'next/link';
import { returnText, heightText } from '@/lib/product-info.mjs';
import { Field } from './ui';

const productAttributes = [
  ['Skin type', 'skin_type'],
  ['Net quantity', 'net_quantity', 'multipack'],
  ['Type', 'type', 'form'],
  ['Flavour', 'flavour', 'flavor'],
  ['Colour', 'color', 'primary_color'],
  ['Fabric', 'fabric', 'pillow_fabric'],
  ['Pattern', 'pattern', 'print_or_pattern_type'],
  ['Brand', 'brand'],
  ['Capacity', 'capacity'],
  ['Concern', 'concern'],
  ['Shelf life (best before)', 'shelf_life_best_before', 'shelf_life'],
  ['Generic name', 'generic_name'],
  ['Country of origin', 'country_of_origin'],
  ['Fit / shape', 'fit_shape'],
  ['Neck', 'neck'],
  ['Sleeve length', 'sleeve_length'],
  ['Pillow cover fabric', 'pillow_cover_fabric'],
  ['Secondary colour', 'secondary_color'],
  ['Product length', 'product_length'],
  ['Product width', 'product_width'],
];

function AttributeList({ rows, className }) {
  return (
    <dl className={className}>
      {rows.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function ProductHighlights({ product }) {
  const data = product.catalog_details || {};
  const rows = productAttributes.flatMap(([label, ...keys]) => {
    const value = keys.map((key) => data[key]).find(
      (item) => (typeof item === 'string' && item.trim()) || typeof item === 'number',
    );
    if (value == null) return [];
    const unit = data.product_dimension_unit || data.dimension_unit;
    const dimension = keys[0] === 'product_length' || keys[0] === 'product_width';
    return [[label, dimension && unit && Number.isFinite(Number(value))
      ? `${Number(value)} ${unit === 'in' ? 'inch' : unit}`
      : value]];
  });
  const height = heightText(product);
  if (height) rows.push(['Height', height]);
  if (!rows.length) return null;
  const highlights = rows.slice(0, 4);
  const additional = rows.slice(4);

  return (
    <section className="pg-product-highlights" aria-label="Product highlights">
      <h3>Product highlights</h3>
      <AttributeList rows={highlights} className="pg-highlight-grid" />
      {additional.length > 0 && (
        <details>
          <summary>Additional details</summary>
          <AttributeList rows={additional} className="pg-highlight-details" />
        </details>
      )}
    </section>
  );
}

// Product-page tabs: details, specifications, reviews (+ form), returns.
export function ProductTabs({ p, variant, tab, setTab, review, busy }) {
  const tabs = [
    ['details', 'Product details'],
    ['specs', 'Specifications'],
    ['reviews', `Reviews${p.review_count ? ` (${p.review_count})` : ''}`],
    ['returns', 'Returns'],
  ];
  return (
  <section className="pg-tabs" id="details">
    <div className="pg-tablist">
      {tabs.map(([key, label]) => (
        <button
          type="button"
          key={key}
          aria-pressed={tab === key}
          onClick={() => setTab(key)}
        >
          {label}
        </button>
      ))}
    </div>
    <div className="pg-tabpanel" id="reviews">
      {tab === 'details' && (
        <>
          <ProductHighlights product={p} />
          {p.description && (
            <p className="market-product-description">{p.description}</p>
          )}
          {p.size_guide && (
            <details className="market-size-guide" open>
              <summary>Size guide</summary>
              <p>{p.size_guide}</p>
            </details>
          )}
        </>
      )}
      {tab === 'specs' && (
        <dl className="pg-spec">
          <dt>Category</dt>
          <dd>{p.category_name || 'General'}</dd>
          <dt>Size</dt>
          <dd>{variant?.size || 'Standard'}</dd>
          <dt>Colour</dt>
          <dd>{variant?.color || 'Standard'}</dd>
          {Object.entries(p.specifications || {}).map(([key, value]) => (
            <div key={key} className="pg-spec-row">
              <dt>{key}</dt>
              <dd>{String(value)}</dd>
            </div>
          ))}
        </dl>
      )}
      {tab === 'reviews' && (
        <div className="pg-reviews">
          <div>
            {p.reviews?.length ? (
              p.reviews.map((r, i) => (
                <article className="pg-review" key={r.id || i}>
                  <span className="pg-rbox">{r.rating} ★</span>
                  <p>{r.comment}</p>
                  <ReviewMedia review={r} />
                </article>
              ))
            ) : (
              <p>No reviews yet.</p>
            )}
          </div>
          <form className="next-panel" onSubmit={review}>
            <h3 className="h5">Write a review</h3>
            <Field label="Rating" name="rating">
              <select className="rbt-input-field" name="rating" id="rating">
                {[5, 4, 3, 2, 1].map((n) => (
                  <option key={n} value={n}>
                    {n} stars
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Your review" name="comment">
              <textarea
                className="rbt-text-field"
                id="comment"
                name="comment"
                rows="4"
                maxLength={2000}
                required
              />
            </Field>
            <button type="submit" className="pg-btn-primary" disabled={busy}>
              Submit review
            </button>
          </form>
        </div>
      )}
      {tab === 'returns' && (
        <p>
          {returnText(p)}.{' '}
          <Link href="/return-policy/">Read the return policy →</Link>
        </p>
      )}
    </div>
  </section>
  );
}
