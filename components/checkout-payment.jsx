'use client';
import { useEffect, useId, useRef, useState } from 'react';
import {
  loadCashfreeScript,
  payCashfreeOrder,
  verifyCashfreeOrder,
} from '@/lib/cashfree-payment.mjs';
import { money } from '@/lib/api.mjs';
import { Button } from './ui';
export default function CheckoutPayment({ order, configured, onPaid }) {
  const [method, setMethod] = useState('upi'),
    [ready, setReady] = useState(false),
    [complete, setComplete] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(''),
    [retry, setRetry] = useState(0);
  const prefix = 'pay-' + useId().replace(/[^a-zA-Z0-9_-]/g, ''),
    session = useRef(null),
    paid = useRef(false);
  const onPaidRef = useRef(onPaid);
  onPaidRef.current = onPaid;
  useEffect(() => {
    if (!order || !configured) return;
    let live = true;
    const mounted = [];
    setReady(false);
    setComplete(false);
    setError('');
    loadCashfreeScript()
      .then(() => {
        if (!live) return;
        const cashfree = window.Cashfree({ mode: 'sandbox' });
        const names =
          method === 'upi'
            ? ['upiQr']
            : ['cardNumber', 'cardHolder', 'cardExpiry', 'cardCvv'];
        const fields = names.map((name) => {
          const field = cashfree.create(
            name,
            name === 'upiQr'
              ? { values: { size: '220px' } }
              : {
                  style: {
                    base: {
                      fontSize: '16px',
                      color: '#242334',
                      padding: '12px',
                      border: '1px solid #ddd',
                      borderRadius: '6px',
                    },
                  },
                },
          );
          mounted.push(field);
          field.on('loaderror', () => {
            if (live)
              setError('The secure payment field could not load. Please retry.');
          });
          field.mount('#' + prefix + '-' + name);
          return field;
        });
        const update = () => {
          if (live) setComplete(fields.every((field) => field.isComplete()));
        };
        fields.forEach((field) => {
          field.on('ready', () => {
            if (live) {
              setReady(true);
              update();
            }
          });
          field.on('change', update);
        });
        if (method === 'card')
          fields[0].on('change', (data) => {
            if (data?.value?.cvvLength)
              fields[3].update({ cvvLength: data.value.cvvLength });
          });
        session.current = { cashfree, component: fields[0] };
      })
      .catch((failure) => {
        if (live) setError(failure.message);
      });
    return () => {
      live = false;
      session.current = null;
      for (const field of mounted) {
        if (typeof field.unmount === 'function') field.unmount();
        else if (typeof field.destroy === 'function') field.destroy();
      }
    };
  }, [order, configured, method, prefix, retry]);
  async function finish(id) {
    if (paid.current) return;
    paid.current = true;
    await onPaidRef.current(id);
  }
  async function pay() {
    if (busy || !ready || !session.current) return;
    setBusy(true);
    setError('');
    try {
      await finish(
        await payCashfreeOrder(
          order,
          session.current.cashfree,
          session.current.component,
        ),
      );
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }
  async function check() {
    setError('');
    try {
      await finish(await verifyCashfreeOrder(order.order_id));
    } catch (failure) {
      setError(failure.message);
    }
  }
  return (
    <section
      className="next-panel own-payment checkout-step-card"
      id="checkout-payment"
    >
      <h2 className="checkout-step-heading">
        <span>2</span> Payment method
      </h2>
      <p>
        Select how you’d like to pay. Your order summary and delivery details stay on
        this page.
      </p>
      <div className="own-payment-methods" role="group" aria-label="Payment method">
        {[
          ['upi', 'UPI / QR', 'Scan with a UPI payment app'],
          ['card', 'Credit / debit card', 'Secure card details'],
        ].map(([value, title, description]) => (
          <button
            type="button"
            key={value}
            aria-pressed={method === value}
            disabled={busy}
            onClick={() => setMethod(value)}
          >
            <strong>{title}</strong>
            <span>{description}</span>
          </button>
        ))}
      </div>
      {!configured ? (
        <p role="status" className="own-payment-note">
          Payments are not available yet. You can review your delivery details and apply
          a coupon.
        </p>
      ) : !order ? (
        <p className="own-payment-note">
          Complete delivery details above and continue to enable payment.
        </p>
      ) : (
        <>
          <div className="own-secure-fields" key={method + '-' + retry}>
            {method === 'upi' ? (
              <>
                <h3 className="h6">Pay with UPI</h3>
                <p>Generate a payment QR here, then scan it using your UPI app.</p>
                <div id={prefix + '-upiQr'} className="own-payment-qr" />
              </>
            ) : (
              <>
                <p>
                  Card details are handled by secure payment fields and are never sent
                  to our server.
                </p>
                {[
                  ['cardNumber', 'Card number'],
                  ['cardHolder', 'Name on card'],
                  ['cardExpiry', 'Expiry date'],
                  ['cardCvv', 'Security code'],
                ].map(([name, label]) => (
                  <div className="own-card-field" key={name}>
                    <span>{label}</span>
                    <div id={prefix + '-' + name} />
                  </div>
                ))}
              </>
            )}
          </div>
          {error && (
            <p role="alert" className="next-error">
              {error}{' '}
              <button
                type="button"
                disabled={busy}
                onClick={() => setRetry((value) => value + 1)}
              >
                Reload payment fields
              </button>
            </p>
          )}
          <Button
            type="button"
            disabled={busy || !ready || (method === 'card' && !complete)}
            onClick={pay}
          >
            {busy
              ? 'Waiting for payment confirmation…'
              : method === 'upi'
                ? 'Generate payment QR'
                : `Pay ${money(order.total)}`}
          </Button>{' '}
          <Button type="button" small secondary onClick={check}>
            Check payment status
          </Button>
        </>
      )}
      <p className="own-payment-security">
        Test mode · Payment is confirmed only after server verification. Your bank or
        UPI app may request authentication.
      </p>
    </section>
  );
}
