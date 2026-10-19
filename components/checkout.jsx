'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { addressText, itemsOf, request, validAddress } from '@/lib/api.mjs';
import { createCashfreeOrder } from '@/lib/cashfree-payment.mjs';
import CheckoutPayment from './checkout-payment';
import { verifyCashfreeOrder } from '@/lib/cashfree-payment.mjs';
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
import { OrderSummary } from './cart';
function CheckoutContent() {
  const cart = useResource('/cart/'),
    addresses = useResource('/customer/addresses/'),
    profile = useResource('/customer/profile/'),
    gateway = useResource('/orders/cashfree/config/');
  const { session, refreshCart } = useStore();
  const [selection, setSelection] = useState(''),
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
      const order = await createCashfreeOrder({
        name: data.name.trim(),
        phone: data.phone.trim(),
        address_id: address.id,
        coupon_code: quote?.coupon_code || '',
      });
      if (order.order_status === 'paid') {
        const id = await verifyCashfreeOrder(order.order_id);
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
    <section className="rbt-section-gap2">
      <div className="container">
        <h1 className="h3 mb--32">Checkout</h1>
        <p className="next-panel" role="status">
          Cashfree sandbox checkout — test payments only. No real money is collected.
          {!gateway.data?.configured &&
            ' Payment testing is not available yet: sandbox API keys must be configured.'}
        </p>
        <div className="row row--30">
          <div className="col-lg-8">
            <div className="rbt-checkout-wrapper-box next-panel">
              <h2 className="h5">1. Delivery details</h2>
              <form onSubmit={submit}>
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
                  <Field label="Delivery address" name="address_id">
                    <select
                      id="address_id"
                      className="rbt-input-field"
                      value={selection}
                      onChange={(e) => setSelection(e.target.value)}
                      disabled={busy}
                    >
                      <option value="">Add a new address</option>
                      {rows.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.label || 'Address'} — {addressText(a)}
                        </option>
                      ))}
                    </select>
                  </Field>
                  {!selection && <AddressFields />}
                  <p>
                    Complete your test payment with Cashfree. Your order is confirmed
                    after verification.
                  </p>
                  {error && (
                    <p role="alert" className="next-error">
                      {error}
                    </p>
                  )}
                  <Button
                    type="submit"
                    disabled={busy || couponBusy || !gateway.data?.configured}
                  >
                    {busy
                      ? 'Verifying test payment…'
                      : 'Continue to Cashfree test payment'}
                  </Button>
                </fieldset>
              </form>
            </div>
            <CheckoutPayment
              order={checkoutOrder}
              configured={!!gateway.data?.configured}
              onPaid={async (id) => {
                await refreshCart().catch(() => {});
                router.push('/checkout-thankyou/?order_id=' + encodeURIComponent(id));
              }}
            />
          </div>
          <div className="col-lg-4">
            <OrderSummary items={items} quote={quote} />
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
          </div>
        </div>
      </div>
    </section>
  );
}
function CashfreeReturn({ orderId }) {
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
    verifyCashfreeOrder(orderId)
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
  return <Loading text="Verifying your Cashfree test payment…" />;
}
export default function Checkout() {
  const query = useSearchParams();
  const returning = query.get('cashfree_order_id');
  return (
    <AuthGate>
      {returning ? <CashfreeReturn orderId={returning} /> : <CheckoutContent />}
    </AuthGate>
  );
}
export function ThankYou() {
  const query = useSearchParams();
  const [verified, setVerified] = useState(false);
  const id = query.get('order_id');
  useEffect(() => {
    setVerified(!!id && sessionStorage.getItem('marketplace_verified_order') === id);
  }, [id]);
  return (
    <AuthGate>
      <section className="rbt-section-gap2">
        <div className="container text-center">
          <h1 className="h3">
            {verified ? 'Thank you for your order!' : 'Check your order status'}
          </h1>
          <p>
            {verified
              ? `Payment for order #${id} has been verified.`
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
