'use client';
import { ReviewMedia } from './review-media';
import Link from 'next/link';
import { returnText, heightText } from '@/lib/product-info.mjs';
import { Field } from './ui';

const productAttributes = [
  ['Skin type', 'skin_type'],
  ['Net quantity', 'net_quantity', 'multipack'],
  ['Type', 'product_type', 'type', 'form'],
  ['Flavour', 'flavour', 'flavor'],
  ['Colour', 'color', 'primary_color'],
  ['Fabric', 'fabric', 'pillow_fabric'],
  ['Material', 'material'],
  ['Filling', 'filling'],
  ['Pattern', 'pattern', 'print_or_pattern_type'],
  ['Brand', 'brand'],
  ['Capacity', 'capacity'],
  ['Concern', 'concern'],
  ['Shelf life (best before)', 'shelf_life_best_before', 'shelf_life'],
  ['Generic name', 'generic_name'],
  ['Country of origin', 'country_of_origin'],
  ['Manufacturer', 'manufacturer_name'],
  ['Packer', 'packer_name'],
  ['Importer', 'importer_name'],
  ['Fit / shape', 'fit_shape'],
  ['Neck', 'neck'],
  ['Sleeve length', 'sleeve_length'],
  ['Cover fabric', 'pillow_cover_fabric', 'cover_fabric'],
  ['Secondary colour', 'secondary_color'],
  ['Product length', 'product_length', 'length'],
  ['Product width', 'product_width', 'width'],
  ['Net weight', 'net_weight_g'],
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
    if (keys[0] === 'net_weight_g') return [[label, `${value} g`]];
    return [[label, dimension && unit && Number.isFinite(Number(value))
      ? `${Number(value)} ${unit === 'in' ? 'inch' : unit}`
      : value]];
  });
  const height = heightText(product);
  if (height) rows.push(['Height', height]);
  if (!rows.length) return null;
  return (
    <section className="pg-product-highlights" aria-label="Product highlights">
      <h3>Product highlights</h3>
      <AttributeList rows={rows} className="pg-highlight-grid" />
    </section>
  );
}

export function ProductDetails({ p, variant, review, busy }) {
  const specs = new Map([
    ['Category', p.category_name],
    ['Size', variant?.size],
    ['Colour', variant?.color],
  ]);
  for (const fields of [p.specifications, variant?.variant_attributes]) {
    for (const [key, value] of Object.entries(fields || {})) {
      const label = key.replaceAll('_', ' ').replace(/^./, (letter) => letter.toUpperCase());
      const values = (Array.isArray(value) ? value : [value]).filter(
        (item) => typeof item === 'number' || (typeof item === 'string' && item.trim()),
      );
      if (values.length) specs.set(label, values.join(', '));
    }
  }
  const rows = [...specs].filter(([, value]) => value);
  return (
    <div className="pg-product-information">
      <section className="pg-product-info-panel" id="details" aria-labelledby="product-details-title">
        <h2 id="product-details-title">Product details</h2>
        {p.description && <p className="market-product-description">{p.description}</p>}
        <ProductHighlights product={p} />
        {rows.length > 0 && (
          <section aria-label="Specifications">
            <h3>Specifications</h3>
            <AttributeList rows={rows} className="pg-highlight-grid" />
          </section>
        )}
        {p.size_guide && (
          <section className="pg-product-size-guide" id="size-guide">
            <h3>Size guide</h3>
            <p>{p.size_guide}</p>
          </section>
        )}
        <section aria-label="Returns">
          <h3>Returns</h3>
          <p>{returnText(p)}. <Link href="/return-policy/">Read the return policy →</Link></p>
        </section>
      </section>
      <section className="pg-product-info-panel" id="reviews" aria-labelledby="product-reviews-title">
        <h2 id="product-reviews-title">Reviews{p.review_count ? ` (${p.review_count})` : ''}</h2>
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
      </section>
    </div>
  );
}
