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
  const count = items.reduce((sum, item) => sum + Number(item.quantity), 0);
  const subtotal = items.reduce(
    (sum, item) => sum + Number(item.price) * Number(item.quantity),
    0,
  );
  const listTotal = items.reduce(
    (sum, item) =>
      sum + Math.max(Number(item.mrp) || 0, Number(item.price)) * Number(item.quantity),
    0,
  );
  const discount = listTotal - subtotal,
    couponOff = quote?.discount > 0 ? Number(quote.discount) : 0,
    prepaidOff = quote?.prepaid_discount > 0 ? Number(quote.prepaid_discount) : 0,
    saved = discount + couponOff + prepaidOff;
  return (
    <section className="pg-sum" id={id} aria-label="Price details">
      <h2>Price details</h2>
      <dl>
        <div>
          <dt>Price ({count} {count === 1 ? 'item' : 'items'})</dt>
          <dd>{money(listTotal)}</dd>
        </div>
        {discount > 0 && (
          <div className="pg-green">
            <dt>Product discount</dt>
            <dd>−{money(discount)}</dd>
          </div>
        )}
        {couponOff > 0 && (
          <div className="pg-green">
            <dt>
              Coupon <code>{quote.coupon_code}</code>
            </dt>
            <dd>−{money(couponOff)}</dd>
          </div>
        )}
        {prepaidOff > 0 && (
          <div className="pg-green">
            <dt>Online payment discount</dt>
            <dd>−{money(prepaidOff)}</dd>
          </div>
        )}
        <div>
          <dt>Delivery</dt>
          <dd className="pg-green">FREE</dd>
        </div>
        <div className="pg-sum-total">
          <dt>{estimate ? 'Estimated total' : 'Total'}</dt>
          <dd aria-live="polite" aria-busy={updating}>
            {updating ? 'Updating…' : money(order?.total ?? quote?.total ?? subtotal)}
          </dd>
        </div>
      </dl>
      {saved > 0 && <p className="pg-saved">You save {money(saved)} on this order</p>}
      <p className="pg-sum-note">
        {estimate
          ? 'Prices are confirmed at checkout.'
          : 'Final amount is confirmed at payment.'}
      </p>
      {children}
    </section>
  );
}
