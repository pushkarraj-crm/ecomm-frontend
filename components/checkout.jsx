'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  SELLER_APP_URL,
  addressText,
  clearSession,
  itemsOf,
  request,
  saveSession,
  validAddress,
} from '@/lib/api.mjs';
import { createPayUOrder, verifyPayUOrder } from '@/lib/payu-payment.mjs';
import CheckoutPayment from './checkout-payment';
import { createCODOrder } from '@/lib/cod-checkout.mjs';
import { useResource, useStore } from './store-provider';
import { AddressFields, AuthGate, Button, Empty, ErrorState, Field, Loading } from './ui';
import CheckoutSummary from './checkout-summary';
import GoogleSignIn from './google-signin';
import { EmptyCart, useServerCart } from './cart';
import {
  AccStep,
  CheckoutShell,
  CouponBox,
  RadioCard,
  forgetCoupon,
  useCoupon,
} from './checkout-parts';

const HERE = '/checkout-delivery-step-one/';

function LoginStep() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  return (
    <div className="pg-login">
      <GoogleSignIn
        role="customer"
        request={request}
        onSuccess={async (data) => {
          if (data.onboarding_required) {
            window.location.href = SELLER_APP_URL + '/signup';
            return;
          }
          // the store picks up the new session and this page switches to the address step
          saveSession(data, data.email);
        }}
      />
      <form
        onSubmit={(e) => {
          e.preventDefault();
          try {
            sessionStorage.setItem('marketplace_signin_email', email.trim());
          } catch {}
          router.push(`/signin/?next=${encodeURIComponent(HERE)}`);
        }}
      >
        <label htmlFor="checkout-email">Email address</label>
        <input
          id="checkout-email"
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <button type="submit" className="pg-btn-primary">
          Continue
        </button>
      </form>
      <p>
        New to Prigamart?{' '}
        <Link href={`/signup/?next=${encodeURIComponent(HERE)}`}>Create an account</Link>
      </p>
    </div>
  );
}

function SignedOutCheckout({ seller }) {
  const { guestCart } = useStore();
  if (!seller && !guestCart.length) return <EmptyCart />;
  return (
    <CheckoutShell
      at={2}
      items={guestCart}
      side={<CheckoutSummary items={guestCart} estimate />}
    >
      <AccStep n={1} title="Login" open>
        {seller ? (
          <p role="status">
            Seller accounts can’t place customer orders.{' '}
            <Link href={`/signin/?next=${encodeURIComponent(HERE)}`}>
              Sign in as a customer
            </Link>{' '}
            to continue.
          </p>
        ) : (
          <LoginStep />
        )}
      </AccStep>
      <AccStep n={2} title="Delivery address" disabled />
      <AccStep n={3} title="Payment" disabled />
    </CheckoutShell>
  );
}

function CheckoutContent() {
  const cart = useServerCart(),
    addresses = useResource('/customer/addresses/'),
    profile = useResource('/customer/profile/'),
    gateway = useResource('/orders/payu/config/');
  const { session, refreshCart } = useStore();
  // after an order the cart must not look stale; fall back to this page's own fetch
  const syncCart = () => refreshCart().catch(() => cart.reload());
  const [selection, setSelection] = useState(''),
    [paymentMode, setPaymentMode] = useState('prepaid'),
    [saved, setSaved] = useState([]),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(''),
    [step, setStep] = useState(2),
    [checkoutOrder, setCheckoutOrder] = useState(null);
  const couponState = useCoupon(),
    { coupon, quote, couponBusy } = couponState;
  const router = useRouter();
  // same sign-out as the account menu, then back here through sign-in with another account
  const [signingOut, setSigningOut] = useState(false);
  async function changeAccount() {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await request('/auth/logout/', { method: 'POST', body: { refresh: session?.refresh } });
    } catch {
    } finally {
      clearSession();
      router.push(`/signin/?next=${encodeURIComponent(HERE)}`);
    }
  }
  useEffect(() => {
    const rows = itemsOf(addresses.data);
    setSelection(String(rows.find((a) => a.is_default)?.id || ''));
  }, [addresses.data]);
  // Online payment can carry sellers' prepaid discounts: ask the server again on every
  // payment-method, coupon or cart change (display only; the order total is the server's).
  const [methodQuote, setMethodQuote] = useState(null),
    [repriceError, setRepriceError] = useState(''),
    [repriceTry, setRepriceTry] = useState(0),
    appliedCode = quote?.coupon_code || '',
    cartKey = cart.items.map((i) => `${i.id}:${i.quantity}`).join(',');
  useEffect(() => {
    let active = true;
    setMethodQuote(null);
    setRepriceError('');
    if (!cartKey) return;
    request('/orders/coupon/preview/', {
      method: 'POST',
      body: { coupon_code: appliedCode, payment_method: paymentMode },
    })
      .then((v) => active && setMethodQuote(v))
      .catch((e) => active && setRepriceError(e.message || 'Please try again.'));
    return () => {
      active = false;
    };
  }, [paymentMode, appliedCode, cartKey, repriceTry]);
  // the coupon quote has no online-payment discount, so say so until the server answers
  const repricing = paymentMode === 'prepaid' && !methodQuote && !repriceError && !!cartKey;
  if ((cart.loading && !cart.items.length) || addresses.loading || profile.loading || gateway.loading)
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
  const items = cart.items,
    rows = [...itemsOf(addresses.data), ...saved];
  if (!items.length) return <Empty title="Your cart is empty" />;
  function goTo(n) {
    setStep(n);
    // move focus to the newly opened step so keyboard and screen-reader users aren't dropped to <body>
    requestAnimationFrame(() => document.getElementById(`checkout-step-${n}`)?.focus());
  }
  function toPayment() {
    if (document.getElementById('checkout-delivery-form')?.reportValidity()) goTo(3);
  }
  async function submit(e) {
    e.preventDefault();
    // Enter in an address field must not place the order before a payment method is chosen
    if (step !== 3) return toPayment();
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
        await syncCart();
        router.push(
          '/checkout-thankyou/?payment_method=cod&order_id=' +
            encodeURIComponent(order.order_id),
        );
      } else if (order.order_status === 'paid') {
        const id = await verifyPayUOrder(order.order_id);
        await syncCart();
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
  const chosen = rows.find((a) => String(a.id) === selection);
  const locked = busy || !!checkoutOrder;
  return (
    <CheckoutShell
      at={step === 3 ? 3 : 2}
      items={items}
      side={
        <>
          <CheckoutSummary
            items={items}
            quote={methodQuote || quote}
            order={checkoutOrder}
            updating={repricing && !checkoutOrder}
          >
            {repriceError && !checkoutOrder && (
              <p className="pg-sum-error" role="alert">
                Couldn’t update the price for this payment method. {repriceError}{' '}
                <button type="button" onClick={() => setRepriceTry((n) => n + 1)}>
                  Retry
                </button>
              </p>
            )}
          </CheckoutSummary>
          <CouponBox state={couponState} locked={locked} />
        </>
      }
    >
      <AccStep n={1} title="Login" done note={`Signed in as ${session.email || 'customer'}`} />
      <AccStep
        n={2}
        title="Delivery address"
        open={step === 2}
        done={step === 3}
        note={
          step === 3
            ? chosen
              ? `${chosen.label || 'Saved address'}: ${addressText(chosen)}`
              : 'New address'
            : undefined
        }
        action={
          step === 3 &&
          !locked && (
            <button type="button" className="pg-btn-outline pg-sm" onClick={() => goTo(2)}>
              Change
            </button>
          )
        }
      >
        <p className="pg-ck-mail">
          Order updates will be sent to <b>{session.email}</b>{' '}
          <button type="button" className="pg-ck-link" onClick={changeAccount} disabled={locked || signingOut}>
            Change
          </button>
        </p>
        <form id="checkout-delivery-form" onSubmit={submit}>
          <fieldset disabled={locked} className="pg-plain">
            <div className="pg-two">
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
            </div>
            <fieldset className="pg-plain" role="radiogroup">
              <legend className="visually-hidden">Choose a delivery address</legend>
              {rows.map((address) => (
                <RadioCard
                  key={address.id}
                  name="delivery_choice"
                  value={address.id}
                  checked={String(address.id) === selection}
                  onChange={() => setSelection(String(address.id))}
                  title={
                    <>
                      {address.label || 'Saved address'}
                      {address.is_default && <em className="pg-tag">Default</em>}
                    </>
                  }
                  sub={addressText(address)}
                />
              ))}
              <RadioCard
                name="delivery_choice"
                value=""
                checked={!selection}
                onChange={() => setSelection('')}
                title="Add a new delivery address"
              />
            </fieldset>
            {!selection && (
              <div className="pg-newaddr">
                <AddressFields />
              </div>
            )}
            <button type="button" className="pg-btn-primary" onClick={toPayment}>
              Deliver here
            </button>
          </fieldset>
        </form>
      </AccStep>
      <AccStep n={3} title="Payment" open={step === 3} disabled={step !== 3}>
        <div role="radiogroup" aria-label="Payment method">
          <RadioCard
            name="payment_mode"
            value="prepaid"
            checked={paymentMode === 'prepaid'}
            onChange={() => setPaymentMode('prepaid')}
            disabled={locked}
            title="Pay online"
            sub="You'll choose UPI, card or net banking on PayU's secure page."
          />
          {gateway.data?.cod_enabled && (
            <RadioCard
              name="payment_mode"
              value="cod"
              checked={paymentMode === 'cod'}
              onChange={() => setPaymentMode('cod')}
              disabled={locked}
              title="Cash on Delivery"
              sub="Pay when it arrives"
            />
          )}
        </div>
        <p className="pg-ck-note" role="status">
          {gateway.data?.mode === 'test' && 'Online payments are in test mode. '}
          Cash on Delivery orders are payable on delivery.
        </p>
        {error && (
          <p role="alert" className="next-error">
            {error}
          </p>
        )}
        {!checkoutOrder && (
          <button
            type="submit"
            form="checkout-delivery-form"
            className="pg-btn-primary pg-wide"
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
                ? 'Place order'
                : 'Continue to payment'}
          </button>
        )}
        {paymentMode === 'prepaid' && (
          <CheckoutPayment
            order={checkoutOrder}
            configured={!!gateway.data?.configured}
            onPaid={async (id) => {
              await syncCart();
              router.push('/checkout-thankyou/?order_id=' + encodeURIComponent(id));
            }}
          />
        )}
        <p className="pg-sum-note">
          By continuing, you agree to our <Link href="/terms-policy/">terms</Link> and{' '}
          <Link href="/return-policy/">return policy</Link>.
        </p>
      </AccStep>
    </CheckoutShell>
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
        <h1>Check payment status</h1>
        <p role="alert">{error}</p>
        <Button onClick={() => setRetry((value) => value + 1)}>Check again</Button>{' '}
        <Link href="/my-order-history/">My orders</Link>
      </section>
    );
  return <Loading text="Verifying your payment…" />;
}
export default function Checkout() {
  const query = useSearchParams();
  const { session, ready } = useStore();
  const returning = query.get('payu_order_id');
  // verifying a PayU return needs the customer's session, so that path keeps the sign-in redirect
  if (returning)
    return (
      <AuthGate>
        <PaymentReturn orderId={returning} />
      </AuthGate>
    );
  if (!ready) return <Loading text="Preparing checkout…" />;
  return session && !session.seller ? (
    <CheckoutContent />
  ) : (
    <SignedOutCheckout seller={!!session?.seller} />
  );
}
const CONFETTI = Array.from({ length: 18 }, (_, n) => ({
  left: `${(n * 37) % 100}%`,
  background: ['var(--pg-blue)', 'var(--pg-orange)', '#2e7d32', 'var(--pg-badge)'][n % 4],
  animationDelay: `${(n % 6) * 0.12}s`,
}));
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
  useEffect(() => {
    if (verified) forgetCoupon();
  }, [verified]);
  return (
    <AuthGate>
      <section className="pg-ck container">
        <div className="pg-done">
          {verified && (
            <div className="pg-confetti" aria-hidden="true">
              {CONFETTI.map((style, n) => (
                <i key={n} style={style} />
              ))}
            </div>
          )}
          {verified && (
            <svg className="pg-tick" viewBox="0 0 52 52" aria-hidden="true">
              <circle cx="26" cy="26" r="24" />
              <path d="M15 27l7 7 15-16" />
            </svg>
          )}
          <h1>{verified ? 'Order placed!' : 'Check your order status'}</h1>
          <p>
            {verified
              ? cod
                ? `Your Cash on Delivery order${reference ? ' ' + reference : ''} is placed. Please pay on delivery.`
                : `Payment for your order${reference ? ' ' + reference : ''} has been verified.`
              : 'Open My orders for the latest payment and delivery status.'}
          </p>
          {verified && (
            <>
              <dl className="pg-oref">
                <div>
                  <dt>Order ID</dt>
                  <dd>{reference || 'See My orders'}</dd>
                </div>
                <div>
                  <dt>Paid by</dt>
                  <dd>{cod ? 'Cash on Delivery' : 'Online (PayU)'}</dd>
                </div>
              </dl>
              <ol className="pg-otrack" aria-label="Order progress">
                {['Ordered', 'Packed', 'Shipped', 'Delivered'].map((name, n) => (
                  <li
                    key={name}
                    className={n ? '' : 'on'}
                    aria-current={n ? undefined : 'step'}
                  >
                    {name}
                  </li>
                ))}
              </ol>
            </>
          )}
          <div className="pg-done-actions">
            <Link className="pg-btn-primary" href="/my-order-history/">
              Track order
            </Link>
            <Link className="pg-btn-outline" href="/">
              Continue shopping
            </Link>
          </div>
        </div>
      </section>
    </AuthGate>
  );
}
