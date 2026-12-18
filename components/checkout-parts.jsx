'use client';
import MarketIcon from './market-icon';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { money, request } from '@/lib/api.mjs';
import { offerText } from '@/lib/offers.mjs';
import { useStore } from './store-provider';

// Cart → Address → Payment; `at` is the current step (1–3).
export function StepsBar({ at, labels = ['Cart', 'Address', 'Payment'] }) {
  return (
    <ol className="pg-steps" aria-label="Checkout progress">
      {labels.map((name, n) => (
        <li
          key={name}
          className={n + 1 < at ? 'ok' : n + 1 === at ? 'on' : ''}
          aria-current={n + 1 === at ? 'step' : undefined}
        >
          <i aria-hidden="true">{n + 1 < at ? '✓' : n + 1}</i>
          {name}
        </li>
      ))}
    </ol>
  );
}

export const itemCount = (n) => `${n} ${n === 1 ? 'item' : 'items'}`;
export const itemName = (i) =>
  i.product_name ||
  (typeof i.product === 'object' ? i.product?.name : i.product) ||
  i.name ||
  'Product';
export const itemVariant = (i) =>
  i.variant_label ||
  [i.size || i.variant?.size, i.color || i.variant?.color].filter(Boolean).join(' / ');

export function CheckoutShell({ at, items, side, children, steps, locked }) {
  return (
    <section className="pg-ck container">
      <StepsBar at={at} labels={steps} />
      <header className="pg-ck-title">
        {!locked && <Link href="/cart/">‹ Back to cart</Link>}
        <h1>
          {steps ? steps[at-1] : 'Checkout'}{' '}
          <span>({itemCount(items.reduce((sum, item) => sum + Number(item.quantity), 0))})</span>
        </h1>
        <span><MarketIcon name="lock" size={16} /> Secure checkout</span>
      </header>
      <div className="pg-ck-grid">
        <div>{children}</div>
        <aside className="pg-ck-side">
          {side}
          {(!steps || at !== 2) && <>
          <ul className="pg-ck-items" aria-label="Items in your order">
            {items.map((item) => {
              const quantity = Number(item.quantity);
              const price = Number(item.price) * quantity;
              const mrp = Number(item.mrp) * quantity;
              const discounted = Number.isFinite(mrp) && mrp > price;
              return (
                <li key={item.id ?? item.variant_id}>
                  <span>
                    {itemName(item)}
                    {itemVariant(item) && <small> · {itemVariant(item)}</small>}
                    <small> × {item.quantity}</small>
                  </span>
                  <span className="pg-ck-item-price">
                    <b>{money(price)}</b>
                    {discounted && (
                      <>
                        <s aria-label={`Original price ${money(mrp)}`}>{money(mrp)}</s>
                        <span className="pg-green">Save {money(mrp - price)}</span>
                      </>
                    )}
                  </span>
                </li>
              );
            })}
          </ul>
          {!locked && <Link className="pg-ck-edit" href="/cart/">
            Change items or quantities
          </Link>}
          </>}
        </aside>
      </div>
    </section>
  );
}

// Collapsed bodies stay in the DOM (hidden) so form fields inside keep their values.
export function AccStep({ n, title, note, open, done, disabled, action, children }) {
  return (
    <section
      className={`pg-acc${open ? ' open' : ''}${done ? ' ok' : ''}${disabled ? ' off' : ''}`}
      aria-disabled={disabled || undefined}
    >
      <header className="pg-acc-head">
        <i aria-hidden="true">{done ? '✓' : n}</i>
        <div>
          <h2 id={`checkout-step-${n}`} tabIndex={-1}>
            {title}
          </h2>
          {note && <small>{note}</small>}
        </div>
        {action}
      </header>
      {children !== undefined && (
        <div className="pg-acc-body" hidden={!open}>
          {children}
        </div>
      )}
    </section>
  );
}

export function RadioCard({ name, value, checked, onChange, disabled, title, sub }) {
  return (
    <label className={`pg-radio${checked ? ' on' : ''}`}>
      <input
        type="radio"
        name={name}
        value={value}
        checked={checked}
        onChange={onChange}
        disabled={disabled}
      />
      <span aria-hidden="true" />
      <div>
        <strong>{title}</strong>
        {sub && <small>{sub}</small>}
      </div>
    </label>
  );
}

const COUPON_KEY = 'marketplace_coupon_code';
export const forgetCoupon = () => {
  try {
    sessionStorage.removeItem(COUPON_KEY);
  } catch {}
};
// Coupon preview state shared by cart and checkout. The server re-checks the code at order creation.
export function useCoupon() {
  const [coupon, setCoupon] = useState(''),
    [quote, setQuote] = useState(null),
    [couponBusy, setCouponBusy] = useState(false),
    [couponMessage, setCouponMessage] = useState('');
  async function preview(code) {
    if (couponBusy || !code.trim()) return;
    setCouponBusy(true);
    setCouponMessage('');
    setQuote(null);
    try {
      const result = await request('/orders/coupon/preview/', {
        method: 'POST',
        body: { coupon_code: code.trim().toUpperCase() },
      });
      setCoupon(result.coupon_code);
      setQuote(result);
      setCouponMessage('Coupon applied. Final amount is checked again at payment.');
      try {
        sessionStorage.setItem(COUPON_KEY, result.coupon_code);
      } catch {}
    } catch (e) {
      // keep the message and typed code, but don't re-apply a rejected code on the next visit
      forgetCoupon();
      setCouponMessage(e.message);
    } finally {
      setCouponBusy(false);
    }
  }
  useEffect(() => {
    let saved = '';
    try {
      saved = sessionStorage.getItem(COUPON_KEY) || '';
    } catch {}
    if (saved) {
      setCoupon(saved);
      preview(saved);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  function change(value) {
    setCoupon(value);
    setQuote(null);
    setCouponMessage('');
    forgetCoupon();
  }
  return {
    coupon,
    quote,
    couponBusy,
    couponMessage,
    preview,
    change,
    apply: (e) => {
      e.preventDefault();
      preview(coupon);
    },
  };
}

export function CouponBox({ state, locked }) {
  const { coupons } = useStore();
  const { coupon, quote, couponBusy, couponMessage, apply, change } = state;
  const [showCoupons, setShowCoupons] = useState(false);
  return (
    <form className="pg-coupon" onSubmit={apply}>
      <label htmlFor="coupon-code">Apply coupon</label>
      <input
        id="coupon-code"
        value={coupon}
        onChange={(e) => change(e.target.value)}
        maxLength={40}
        autoCapitalize="characters"
        autoComplete="off"
        disabled={locked || couponBusy}
        placeholder="Enter coupon code"
      />
      {!quote && (
        <button type="submit" disabled={locked || couponBusy || !coupon.trim()}>
          {couponBusy ? 'Checking…' : 'Apply'}
        </button>
      )}
      {coupon.trim() && (
        <button type="button" disabled={locked || couponBusy} onClick={() => change('')}>
          Remove
        </button>
      )}
      {couponMessage && <p role="status">{couponMessage}</p>}
      {!quote && (
        <>
          <button
            type="button"
            className="pg-coupon-toggle"
            aria-expanded={showCoupons}
            aria-controls="coupon-offers"
            onClick={() => setShowCoupons((open) => !open)}
          >
            {showCoupons ? 'Hide coupons' : 'Show coupons'}
          </button>
          {showCoupons &&
            (coupons.length > 0 ? (
              <ul className="pg-coupon-offers" id="coupon-offers">
                {coupons.map((c) => (
                  <li key={c.code}>
                    <button
                      type="button"
                      disabled={locked || couponBusy}
                      onClick={() => {
                        change(c.code);
                        setShowCoupons(false);
                      }}
                    >
                      {offerText(c)}
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="pg-coupon-none" id="coupon-offers">
                No coupons available right now.
              </p>
            ))}
        </>
      )}
    </form>
  );
}
