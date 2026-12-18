'use client';
import { useEffect, useState } from 'react';
import { checkedPayUFields, verifyPayUOrder } from '@/lib/payu-payment.mjs';
import { money } from '@/lib/api.mjs';
import { Button } from './ui';

// Online payment only; Cash on Delivery is chosen in the checkout payment step.
export default function CheckoutPayment({ order, configured, onPaid }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    const restore = () => setBusy(false);
    window.addEventListener('pageshow', restore);
    return () => window.removeEventListener('pageshow', restore);
  }, []);
  let fields = null;
  try {
    if (order) fields = checkedPayUFields(order);
  } catch {}
  async function check() {
    setBusy(true);
    setError('');
    try {
      await onPaid(await verifyPayUOrder(order.order_id));
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="own-payment pg-payment" id="checkout-payment">
      {!configured ? (
        <p role="status">Payments are not available yet.</p>
      ) : !fields ? (
        order && <p>Complete delivery details and continue to payment.</p>
      ) : (
        <>
          <div className="pg-pay-review">
            <span>Pay online with PayU</span>
            <strong>{money(order.total)}</strong>
          </div>
          <form
            action={order.payment.action}
            method="post"
            autoComplete="off"
            onSubmit={() => setBusy(true)}
          >
            {Object.entries(fields).map(([name, value]) => (
              <input key={name} type="hidden" name={name} value={value} />
            ))}
            <Button type="submit" disabled={busy} className="pg-btn-primary pg-wide">
              {busy ? 'Opening PayU…' : 'Pay ' + money(order.total) + ' securely on PayU'}
            </Button>
          </form>
          <p className="own-payment-note">
            You'll choose UPI, card or net banking on PayU's secure page. Your order
            is confirmed only after verification. If you already paid, check the status below before trying again.
          </p>
          {order.payment.mode === 'test' && (
            <p className="own-payment-note">Test mode — no real money is charged.</p>
          )}
          <Button type="button" disabled={busy} onClick={check}>
            I've paid — check status
          </Button>
          {error && (
            <p role="alert" className="next-error">
              {error}
            </p>
          )}
        </>
      )}
    </section>
  );
}
