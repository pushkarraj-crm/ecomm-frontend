'use client';
import { ReviewMedia } from './review-media';
import Link from 'next/link';
import { returnText, heightText } from '@/lib/product-info.mjs';
import { Field } from './ui';

const productAttributes = [
  ['Type', 'product_type', 'type', 'form'],
  ['Brand', 'brand'],
  ['Net quantity', 'net_quantity', 'multipack'],
  ['Colour', 'color', 'primary_color'],
  ['Fabric', 'fabric', 'pillow_fabric'],
  ['Material', 'material'],
  ['Filling', 'filling'],
  ['Pattern', 'pattern', 'print_or_pattern_type'],
  ['Skin type', 'skin_type'],
  ['Flavour', 'flavour', 'flavor'],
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

function AttributeList({ rows }) {
  return (
    <dl className="pg-attribute-list">
      {rows.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function catalogAttributes(product) {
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
  return rows;
}

const primaryOrder = [
  'type', 'brand', 'category', 'size', 'colour', 'net quantity', 'material',
  'fabric', 'cover fabric', 'filling', 'pattern', 'product length',
  'product width', 'height', 'net weight',
];
const additionalDetails = /\b(?:manufacturer|manufactured|manufacturing|packer|packed|packing|importer|imported|seller)\b|country of origin|made in/i;

function attributeKey(label) {
  return label.trim().toLowerCase().replace(/[_-]+/g, ' ').replace(/\bcolor\b/g, 'colour');
}

export function ProductDetails({ p, variant, review, busy }) {
  const specs = new Map();
  function setDetail(label, value) {
    if (value != null && String(value).trim()) specs.set(attributeKey(label), [label, value]);
  }
  for (const [label, value] of catalogAttributes(p)) setDetail(label, value);
  for (const fields of [p.specifications, variant?.variant_attributes]) {
    for (const [key, value] of Object.entries(fields || {})) {
      const label = key.replaceAll('_', ' ').replace(/^./, (letter) => letter.toUpperCase());
      const values = (Array.isArray(value) ? value : [value]).filter(
        (item) => typeof item === 'number' || (typeof item === 'string' && item.trim()),
      );
      if (values.length && !/^description$/i.test(label)) setDetail(label, values.join(', '));
    }
  }
  setDetail('Category', p.category_name);
  setDetail('Size', variant?.size);
  setDetail('Colour', variant?.color);
  const ordered = [
    ...primaryOrder.filter((key) => specs.has(key)).map((key) => specs.get(key)),
    ...[...specs].filter(([key]) => !primaryOrder.includes(key)).map(([, row]) => row),
  ];
  const rows = ordered.filter(([label]) => !additionalDetails.test(attributeKey(label)));
  const moreRows = ordered.filter(([label]) => additionalDetails.test(attributeKey(label)));
  if (p.seller?.id && p.seller.store_name) {
    moreRows.push(['Sold by', <Link href={`/shop/?seller=${p.seller.id}`}>{p.seller.store_name}</Link>]);
  }
  return (
    <div className="pg-product-information">
      <section className="pg-product-info-panel" id="details" aria-labelledby="product-details-title">
        <h2 id="product-details-title">Product details</h2>
        {rows.length > 0 && <AttributeList rows={rows} />}
        {moreRows.length > 0 && (
          <details className="pg-product-more">
            <summary>
              <span className="pg-more-open">View more</span>
              <span className="pg-more-close">View less</span>
            </summary>
            <AttributeList rows={moreRows} />
          </details>
        )}
        {p.description?.trim() && (
          <AttributeList rows={[[ 'Description', p.description ]]} />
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
