'use client';
import { money } from '@/lib/api.mjs';
// Display only: the payable total is always the server's (order, then coupon preview);
// the item subtotal is the fallback before either exists, as before.
export default function CheckoutSummary({
  items,
  quote,
  order,
  estimate = false,
  updating = false,
  id,
  children,
}) {
  const subtotal = items.reduce(
    (sum, item) => sum + Number(item.price) * Number(item.quantity),
    0,
  );
  const listTotal = items.reduce(
    (sum, item) =>
      sum + Math.max(Number(item.mrp) || 0, Number(item.price)) * Number(item.quantity),
    0,
  );
  const total = order?.total ?? quote?.total ?? subtotal;
  const saved = Math.round((listTotal - total) * 100) / 100;
  return (
    <section className="pg-sum" id={id} aria-label="Order summary">
      <h2>Order summary</h2>
      <dl>
        {!updating && saved > 0 && (
          <div className="pg-green">
            <dt>Discount</dt>
            <dd>−{money(saved)}</dd>
          </div>
        )}
        <div className="pg-sum-total">
          <dt>{estimate ? 'Estimated total' : 'Total'}</dt>
          <dd aria-live="polite" aria-busy={updating}>
            {updating ? 'Updating…' : money(total)}
          </dd>
        </div>
      </dl>
      <p className="pg-sum-note">
        {estimate
          ? 'Prices are confirmed at checkout.'
          : 'Final amount is confirmed at payment.'}
      </p>
      {children}
    </section>
  );
}
