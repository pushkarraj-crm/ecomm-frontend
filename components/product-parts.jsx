'use client';
import Link from 'next/link';
import { returnText, heightText } from '@/lib/product-info.mjs';
import { Field } from './ui';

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
          <p className="market-product-description">{p.description}</p>
          {heightText(p) && <p className="market-product-height"><strong>Height:</strong> {heightText(p)}</p>}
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
