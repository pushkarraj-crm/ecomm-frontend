'use client';
import Link from 'next/link';
import { money } from '@/lib/api.mjs';
export default function CheckoutSummary({
  items,
  quote,
  order,
  disabled,
  busy,
  paymentMode,
}) {
  const count = items.reduce((sum, item) => sum + Number(item.quantity), 0);
  const subtotal = items.reduce(
    (sum, item) => sum + Number(item.price) * Number(item.quantity),
    0,
  );
  return (
    <section className="checkout-order-summary">
      <h2>Order Summary</h2>
      <dl>
        <div>
          <dt>Items ({count})</dt>
          <dd>{money(subtotal)}</dd>
        </div>
        {quote?.discount > 0 && (
          <div className="checkout-discount">
            <dt>Coupon discount</dt>
            <dd>−{money(quote.discount)}</dd>
          </div>
        )}
        <div className="checkout-grand-total">
          <dt>Order total</dt>
          <dd>{money(order?.total ?? quote?.total ?? subtotal)}</dd>
        </div>
      </dl>
      {!order ? (
        <button
          className="checkout-yellow-button"
          type="submit"
          form="checkout-delivery-form"
          disabled={disabled}
        >
          {busy
            ? 'Please wait…'
            : paymentMode === 'cod'
              ? 'Place Cash on Delivery order'
              : 'Continue to payment'}
        </button>
      ) : (
        <button
          className="checkout-yellow-button"
          type="button"
          onClick={() =>
            document
              .getElementById('checkout-payment')
              ?.scrollIntoView({ behavior: 'smooth' })
          }
        >
          Complete payment
        </button>
      )}
      <p>
        {paymentMode === 'cod'
          ? 'Pay the order total on delivery. No online payment is required.'
          : 'Your order is confirmed after payment is verified.'}
      </p>
      <p className="checkout-summary-terms">
        By continuing, you agree to our <Link href="/terms-policy/">terms</Link> and{' '}
        <Link href="/return-policy/">return policy</Link>.
      </p>
      <Link className="checkout-edit-cart" href="/cart/">
        Return to cart
      </Link>
    </section>
  );
}
