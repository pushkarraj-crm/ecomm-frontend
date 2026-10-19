'use client';
import { useEffect, useState } from 'react';
import { checkedPayUFields, verifyPayUOrder } from '@/lib/payu-payment.mjs';
import { money } from '@/lib/api.mjs';
import { Button } from './ui';

export default function CheckoutPayment({
  order,
  configured,
  onPaid,
  codEnabled,
  onMethodChange,
}) {
  const [method, setMethod] = useState('card');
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
    <section
      className="next-panel own-payment checkout-step-card"
      id="checkout-payment"
    >
      <h2 className="checkout-step-heading">
        <span>2</span> Payment method
      </h2>
      <p>Choose how you’d like to pay.</p>
      <div className="own-payment-methods" role="group" aria-label="Payment method">
        {[
          ['card', 'Credit / debit card', 'Enter test card details'],
          ['bank', 'Net banking', 'Authorize with your bank'],
          ...(codEnabled
            ? [['cod', 'Cash on Delivery', 'Pay when your order arrives']]
            : []),
        ].map(([value, title, description]) => (
          <button
            key={value}
            type="button"
            aria-pressed={method === value}
            disabled={busy || (value === 'cod' && !!order)}
            onClick={() => {
              setMethod(value);
              onMethodChange?.(value === 'cod' ? 'cod' : 'prepaid');
            }}
          >
            <strong>{title}</strong>
            <span>{description}</span>
          </button>
        ))}
      </div>
      {method === 'cod' ? (
        <p className="own-payment-note">
          Pay on delivery. Complete your address and select Place Cash on Delivery order
          above. No online payment is required.
        </p>
      ) : !configured ? (
        <p role="status">Payments are not available yet.</p>
      ) : !fields ? (
        <p>Complete delivery details and continue to payment.</p>
      ) : (
        <>
          <form
            action={order.payment.action}
            method="post"
            autoComplete="off"
            onSubmit={() => setBusy(true)}
          >
            {Object.entries(fields).map(([name, value]) => (
              <input key={name} type="hidden" name={name} value={value} />
            ))}
            <input type="hidden" name="pg" value={method === 'card' ? 'CC' : 'NB'} />
            {method === 'card' ? (
              <div className="payu-card-fields" key="card">
                <input type="hidden" name="bankcode" value="CC" />
                <p className="own-payment-note">
                  Test mode. Use PayU test card details only. Your bank may open an
                  authentication page.
                </p>
                <label>
                  Name on card
                  <input name="ccname" required maxLength={100} autoComplete="off" />
                </label>
                <label>
                  Card number
                  <input
                    name="ccnum"
                    required
                    inputMode="numeric"
                    pattern="[0-9]{13,19}"
                    maxLength={19}
                    autoComplete="off"
                  />
                </label>
                <div className="payu-card-row">
                  <label>
                    Expiry month
                    <select name="ccexpmon" required defaultValue="">
                      <option value="" disabled>
                        MM
                      </option>
                      {Array.from({ length: 12 }, (_, i) =>
                        String(i + 1).padStart(2, '0'),
                      ).map((value) => (
                        <option key={value}>{value}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Expiry year
                    <select name="ccexpyr" required defaultValue="">
                      <option value="" disabled>
                        YYYY
                      </option>
                      {Array.from(
                        { length: 16 },
                        (_, i) => new Date().getFullYear() + i,
                      ).map((value) => (
                        <option key={value}>{value}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    CVV
                    <input
                      type="password"
                      name="ccvv"
                      required
                      inputMode="numeric"
                      pattern="[0-9]{3,4}"
                      maxLength={4}
                      autoComplete="off"
                    />
                  </label>
                </div>
              </div>
            ) : (
              <div className="payu-card-fields" key="bank">
                <label>
                  Select bank
                  <select name="bankcode" required defaultValue="">
                    <option value="" disabled>
                      Choose your bank
                    </option>
                    <option value="AXIB">Axis Bank</option>
                    <option value="HDFB">HDFC Bank</option>
                    <option value="ICIB">ICICI Bank</option>
                    <option value="SBIB">State Bank of India</option>
                    <option value="KKBK">Kotak Mahindra Bank</option>
                  </select>
                </label>
                <p>
                  You’ll authorize this payment on your bank’s page and return here.
                </p>
              </div>
            )}
            <Button type="submit" disabled={busy}>
              {busy ? 'Opening bank authentication…' : 'Pay ' + money(order.total)}
            </Button>
          </form>
          <p className="own-payment-note">
            Payment details go directly to PayU. Your order is confirmed only after
            server verification.
          </p>
          <Button type="button" disabled={busy} onClick={check}>
            Check payment status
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
