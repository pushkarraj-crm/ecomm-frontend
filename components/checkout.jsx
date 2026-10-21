'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { addressText, itemsOf, money, request, validAddress } from '@/lib/api.mjs';
import { createPayUOrder, verifyPayUOrder } from '@/lib/payu-payment.mjs';
import CheckoutPayment from './checkout-payment';
import { createCODOrder } from '@/lib/cod-checkout.mjs';
import { useResource, useStore } from './store-provider';
import {
  AddressFields,
  AuthGate,
  Button,
  Empty,
  ErrorState,
  Field,
  Loading,
} from './ui';
import CheckoutSummary from './checkout-summary';
function CheckoutContent() {
  const cart = useResource('/cart/'),
    addresses = useResource('/customer/addresses/'),
    profile = useResource('/customer/profile/'),
    gateway = useResource('/orders/payu/config/');
  const { session, refreshCart } = useStore();
  const [selection, setSelection] = useState(''),
    [paymentMode, setPaymentMode] = useState('prepaid'),
    [saved, setSaved] = useState([]),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(''),
    [coupon, setCoupon] = useState(''),
    [quote, setQuote] = useState(null),
    [couponBusy, setCouponBusy] = useState(false),
    [couponMessage, setCouponMessage] = useState(''),
    [checkoutOrder, setCheckoutOrder] = useState(null);
  const router = useRouter();
  useEffect(() => {
    const rows = itemsOf(addresses.data);
    setSelection(String(rows.find((a) => a.is_default)?.id || ''));
  }, [addresses.data]);
  if (cart.loading || addresses.loading || profile.loading || gateway.loading)
    return <Loading text="Preparing checkout…" />;
  const failure =
    cart.error ||
    gateway.error ||
    (addresses.error?.status !== 404 ? addresses.error : null) ||
    (profile.error?.status !== 404 ? profile.error : null);
  if (failure)
    return (
      <ErrorState
        error={failure}
        retry={() => {
          cart.reload();
          addresses.reload();
          profile.reload();
          gateway.reload();
        }}
      />
    );
  const items = cart.data?.items || [],
    rows = [...itemsOf(addresses.data), ...saved];
  if (!items.length) return <Empty title="Your cart is empty" />;
  async function applyCoupon(e) {
    e.preventDefault();
    if (couponBusy || !coupon.trim()) return;
    setCouponBusy(true);
    setCouponMessage('');
    setQuote(null);
    try {
      const result = await request('/orders/coupon/preview/', {
        method: 'POST',
        body: { coupon_code: coupon.trim().toUpperCase() },
      });
      setCoupon(result.coupon_code);
      setQuote(result);
      setCouponMessage('Coupon applied. Final amount is checked again at payment.');
    } catch (e) {
      setCouponMessage(e.message);
    } finally {
      setCouponBusy(false);
    }
  }
  async function submit(e) {
    e.preventDefault();
    if (busy || couponBusy || checkoutOrder) return;
    if (coupon.trim() && !quote) {
      setError('Apply your coupon code or clear it before continuing to payment.');
      return;
    }
    setBusy(true);
    setError('');
    const data = Object.fromEntries(new FormData(e.currentTarget));
    try {
      let address = rows.find((a) => String(a.id) === selection);
      if (!selection) {
        const body = {};
        for (const key of [
          'label',
          'address_line_1',
          'address_line_2',
          'landmark',
          'city',
          'state',
          'postal_code',
          'country',
        ])
          body[key] = data[key];
        body.is_default = data.is_default === 'on';
        const result = await request('/customer/addresses/', { method: 'POST', body });
        address = result.id ? result : result.address;
        if (!address?.id)
          throw new Error('Your address was saved. Reload checkout to select it.');
        setSaved((current) => [...current, address]);
        setSelection(String(address.id));
      }
      if (!validAddress(address))
        throw new Error(
          'This address needs street, city, state and postal code. Edit it in My account or add a new address.',
        );
      const order = await (paymentMode === 'cod' ? createCODOrder : createPayUOrder)({
        name: data.name.trim(),
        phone: data.phone.trim(),
        address_id: address.id,
        coupon_code: quote?.coupon_code || '',
      });
      if (paymentMode === 'cod') {
        await refreshCart().catch(() => {});
        router.push(
          '/checkout-thankyou/?payment_method=cod&order_id=' +
            encodeURIComponent(order.order_id),
        );
      } else if (order.order_status === 'paid') {
        const id = await verifyPayUOrder(order.order_id);
        await refreshCart().catch(() => {});
        router.push('/checkout-thankyou/?order_id=' + encodeURIComponent(id));
      } else {
        setCheckoutOrder(order);
        requestAnimationFrame(() =>
          document
            .getElementById('checkout-payment')
            ?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
        );
      }
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="rbt-section-gap2 own-checkout-page">
      <div className="container">
        <header className="checkout-titlebar">
          <Link href="/cart/">‹ Back to cart</Link>
          <h1>
            Checkout{' '}
            <span>
              ({items.reduce((sum, item) => sum + Number(item.quantity), 0)} items)
            </span>
          </h1>
          <span className="checkout-secure-label">🔒 Secure checkout</span>
        </header>
        <ol className="checkout-progress" aria-label="Checkout progress">
          <li aria-current={!checkoutOrder ? 'step' : undefined}>
            <span>1</span> Delivery address
          </li>
          <li aria-current={checkoutOrder ? 'step' : undefined}>
            <span>2</span> Payment method
          </li>
          <li>
            <span>3</span> Review your order
          </li>
        </ol>
        <p className="checkout-test-notice" role="status">
          Online payments are in test mode. Cash on Delivery orders are payable on
          delivery.
        </p>
        <div className="own-checkout-grid">
          <div className="own-checkout-main">
            <div className="rbt-checkout-wrapper-box next-panel checkout-step-card">
              <h2 className="checkout-step-heading">
                <span>1</span> Delivery address
              </h2>
              <form id="checkout-delivery-form" onSubmit={submit}>
                <fieldset
                  disabled={busy || !!checkoutOrder}
                  style={{ border: 0, padding: 0 }}
                >
                  <Field
                    label="Full name"
                    name="name"
                    defaultValue={profile.data?.name || ''}
                    autoComplete="name"
                  />
                  <Field
                    label="Phone number"
                    name="phone"
                    type="tel"
                    defaultValue={profile.data?.mobile_number || ''}
                    autoComplete="tel"
                  />
                  <fieldset className="checkout-address-options">
                    <legend>Choose a delivery address</legend>
                    {rows.map((address) => (
                      <label
                        key={address.id}
                        className={String(address.id) === selection ? 'selected' : ''}
                      >
                        <input
                          type="radio"
                          name="delivery_choice"
                          value={address.id}
                          checked={String(address.id) === selection}
                          onChange={() => setSelection(String(address.id))}
                        />
                        <div>
                          <strong>{address.label || 'Saved address'}</strong>
                          <p>{addressText(address)}</p>
                          {address.is_default && <small>Default address</small>}
                        </div>
                      </label>
                    ))}
                    <label className={!selection ? 'selected' : ''}>
                      <input
                        type="radio"
                        name="delivery_choice"
                        value=""
                        checked={!selection}
                        onChange={() => setSelection('')}
                      />
                      <strong>Add a new delivery address</strong>
                    </label>
                  </fieldset>
                  {!selection && <AddressFields />}
                  <p>
                    Choose your payment method below. Your order is confirmed after
                    verification.
                  </p>
                  {error && (
                    <p role="alert" className="next-error">
                      {error}
                    </p>
                  )}
                  <Button
                    type="submit"
                    disabled={
                      busy ||
                      couponBusy ||
                      (paymentMode === 'cod'
                        ? !gateway.data?.cod_enabled
                        : !gateway.data?.configured)
                    }
                  >
                    {busy
                      ? 'Preparing your order…'
                      : paymentMode === 'cod'
                        ? 'Place Cash on Delivery order'
                        : 'Continue to payment'}
                  </Button>
                </fieldset>
              </form>
            </div>
            <CheckoutPayment
              codEnabled={!!gateway.data?.cod_enabled}
              onMethodChange={setPaymentMode}
              order={checkoutOrder}
              configured={!!gateway.data?.configured}
              onPaid={async (id) => {
                await refreshCart().catch(() => {});
                router.push('/checkout-thankyou/?order_id=' + encodeURIComponent(id));
              }}
            />
            <section className="next-panel checkout-step-card checkout-review">
              <h2 className="checkout-step-heading">
                <span>3</span> Review your order
              </h2>
              <Link href="/cart/">Change items or quantities</Link>
              {items.map((item) => (
                <article key={item.id}>
                  <div className="checkout-item-image" aria-hidden="true">
                    ▣
                  </div>
                  <div>
                    <h3>
                      {item.product_name ||
                        (typeof item.product === 'object'
                          ? item.product.name
                          : item.product) ||
                        'Product'}
                    </h3>
                    <p>
                      {[
                        item.size || item.variant?.size,
                        item.color || item.variant?.color,
                      ]
                        .filter(Boolean)
                        .join(' / ')}
                    </p>
                    <strong>{money(item.price)}</strong>
                    <p>Quantity: {item.quantity}</p>
                  </div>
                  <strong>{money(Number(item.price) * Number(item.quantity))}</strong>
                </article>
              ))}
            </section>
          </div>
          <aside className="own-checkout-sidebar">
            <CheckoutSummary
              paymentMode={paymentMode}
              items={items}
              quote={quote}
              order={checkoutOrder}
              busy={busy}
              disabled={
                busy ||
                couponBusy ||
                (paymentMode === 'cod'
                  ? !gateway.data?.cod_enabled
                  : !gateway.data?.configured)
              }
            />

            <form className="next-panel market-coupon-form" onSubmit={applyCoupon}>
              <h2 className="h5">Coupon code</h2>
              <label htmlFor="coupon-code">Have a coupon? Enter it below.</label>
              <input
                id="coupon-code"
                value={coupon}
                onChange={(e) => {
                  setCoupon(e.target.value);
                  setQuote(null);
                  setCouponMessage('');
                }}
                maxLength={40}
                autoCapitalize="characters"
                autoComplete="off"
                disabled={busy || couponBusy || !!checkoutOrder}
                placeholder="Enter coupon code"
              />
              <Button
                type="submit"
                small
                secondary
                disabled={couponBusy || busy || !!checkoutOrder || !coupon.trim()}
              >
                {couponBusy ? 'Checking…' : 'Apply coupon'}
              </Button>
              {quote && (
                <div>
                  <p>
                    Discount: −
                    {new Intl.NumberFormat('en-IN', {
                      style: 'currency',
                      currency: 'INR',
                    }).format(quote.discount)}
                  </p>
                  <strong>
                    Payable:{' '}
                    {new Intl.NumberFormat('en-IN', {
                      style: 'currency',
                      currency: 'INR',
                    }).format(quote.total)}
                  </strong>
                  <button
                    type="button"
                    disabled={busy || !!checkoutOrder}
                    onClick={() => {
                      setQuote(null);
                      setCoupon('');
                      setCouponMessage('');
                    }}
                  >
                    Remove coupon
                  </button>
                </div>
              )}
              {couponMessage && <p role="status">{couponMessage}</p>}
            </form>
          </aside>
        </div>
      </div>
    </section>
  );
}
function PaymentReturn({ orderId }) {
  const router = useRouter();
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let live = true;
    if (!/^\d+$/.test(orderId)) {
      setError('Invalid order reference. Open My orders to check payment status.');
      return;
    }
    setError('');
    verifyPayUOrder(orderId)
      .then(() => {
        if (live)
          router.replace('/checkout-thankyou/?order_id=' + encodeURIComponent(orderId));
      })
      .catch((failure) => {
        if (live) setError(failure.message);
      });
    return () => {
      live = false;
    };
  }, [orderId, router, retry]);
  if (error)
    return (
      <section className="container next-panel">
        <h1>Check test payment status</h1>
        <p role="alert">{error}</p>
        <Button onClick={() => setRetry((value) => value + 1)}>Check again</Button>{' '}
        <Link href="/my-order-history/">My orders</Link>
      </section>
    );
  return <Loading text="Verifying your payment…" />;
}
export default function Checkout() {
  const query = useSearchParams();
  const returning = query.get('payu_order_id');
  return (
    <AuthGate>
      {returning ? <PaymentReturn orderId={returning} /> : <CheckoutContent />}
    </AuthGate>
  );
}
export function ThankYou() {
  const query = useSearchParams();
  const [reference, setReference] = useState('');
  const [verified, setVerified] = useState(false);
  const cod = query.get('payment_method') === 'cod';
  const id = query.get('order_id');
  useEffect(() => {
    try {
      const saved = JSON.parse(
        sessionStorage.getItem('marketplace_order_reference') || 'null',
      );
      setReference(saved?.id === id ? saved.number : '');
    } catch {
      setReference('');
    }
    setVerified(
      !!id &&
        sessionStorage.getItem(
          cod ? 'marketplace_confirmed_cod_order' : 'marketplace_verified_order',
        ) === id,
    );
  }, [id, cod]);
  return (
    <AuthGate>
      <section className="rbt-section-gap2">
        <div className="container text-center">
          <h1 className="h3">
            {verified ? 'Thank you for your order!' : 'Check your order status'}
          </h1>
          <p>
            {verified
              ? cod
                ? `Your Cash on Delivery order${reference ? ' ' + reference : ''} is placed. Please pay on delivery.`
                : `Payment for your order${reference ? ' ' + reference : ''} has been verified.`
              : 'Open My orders for the latest payment and delivery status.'}
          </p>
          <Link className="rbt-btn" href="/my-order-history/">
            My orders
          </Link>{' '}
          <Link className="rbt-btn rbt-btn-border" href="/shop/">
            Continue shopping
          </Link>
        </div>
      </section>
    </AuthGate>
  );
}
