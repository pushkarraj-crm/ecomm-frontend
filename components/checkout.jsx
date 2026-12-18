'use client';
import Link from 'next/link';
import { useEffect, useState, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  SELLER_APP_URL,
  addressText,
  clearSession,
  itemsOf,
  money,
  request,
  saveSession,
  validAddress,
} from '@/lib/api.mjs';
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
import { Receipt } from './order-tools';
import GoogleSignIn from './google-signin';
import { EmptyCart, useServerCart } from './cart';
import {
  AccStep,
  CheckoutShell,
  CouponBox,
  RadioCard,
  forgetCoupon,
  useCoupon,
  itemName, itemVariant,
} from './checkout-parts';

const HERE = '/checkout-delivery-step-one/';

function LoginStep() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  return (
    <div className="pg-login">
      <GoogleSignIn
        headingTag="h3"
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
        <Link href={`/signup/?next=${encodeURIComponent(HERE)}`}>
          Create an account
        </Link>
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
      <AccStep n={1} title="Sign in" open>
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
  const [step, setStep] = useState(1);
  const [delivery, setDelivery] = useState(null);
  const confirmCOD = useRef(null);
  function go(next) {
    setError('');
    setStep(next);
    window.scrollTo(0, 0);
  }
  const [selection, setSelection] = useState(''),
    [paymentMode, setPaymentMode] = useState('prepaid'),
    [saved, setSaved] = useState([]),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(''),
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
      await request('/auth/logout/', {
        method: 'POST',
        body: { refresh: session?.refresh },
      });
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
  const repricing =
    !methodQuote && !repriceError && !!cartKey;
  if (
    (cart.loading && !cart.items.length) ||
    addresses.loading ||
    profile.loading ||
    gateway.loading
  )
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
  async function submit(e) {
    e.preventDefault();
    if (busy || couponBusy || checkoutOrder) return;
    const data = Object.fromEntries(new FormData(e.currentTarget));
    if (step === 1) {
      const destination = selection ? rows.find(a => String(a.id) === selection) : data;
      if (!validAddress(destination) || !data.name.trim() || !data.phone.trim()) {
        setError('Check your name, phone, street, city, state and postal code.');
        return;
      }
      setDelivery({ name: data.name.trim(), phone: data.phone.trim(), address: addressText(destination), cartKey });
      go(2);
      return;
    }
    if (step !== 3 || delivery?.cartKey !== cartKey) return go(1);
    if (repricing || repriceError) return;
    if (paymentMode === 'cod' && e.nativeEvent.submitter?.value !== 'confirm-cod') {
      confirmCOD.current.showModal();
      return;
    }
    confirmCOD.current?.close();
    if (
      paymentMode === 'cod' ? !gateway.data?.cod_enabled : !gateway.data?.configured
    ) {
      setError('This payment method is not available. Choose another method.');
      return;
    }
    if (coupon.trim() && !quote) {
      setError('Apply your coupon code or clear it before continuing to payment.');
      return;
    }
    setBusy(true);
    setError('');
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
  const locked = busy || !!checkoutOrder;
  return (
    <CheckoutShell
      at={step}
      steps={['Address', 'Confirm details', 'Payment']}
      locked={locked}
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
          <h2 className="pg-saving-title">Coupons & savings</h2>
          <CouponBox state={couponState} locked={locked} />
        </>
      }
    >
      <div hidden={step !== 1}>

      <AccStep n={1} title="Delivery address" open>
        <p className="pg-ck-mail">
          Order updates will be sent to <b>{session.email}</b>{' '}
          <button
            type="button"
            className="pg-ck-link"
            onClick={changeAccount}
            disabled={locked || signingOut}
          >
            Change
          </button>
        </p>
        <form
          id="checkout-delivery-form"
          onSubmit={submit}
          onKeyDown={(event) => {
            // Keep Enter in address inputs from accidentally placing an order.
            if (event.key === 'Enter' && event.target.tagName === 'INPUT')
              event.preventDefault();
          }}
        >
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
          </fieldset>
        </form>
      </AccStep>
      {error && <p role="alert" className="next-error">{error}</p>}
      <button type="submit" form="checkout-delivery-form" className="pg-btn-primary pg-wide pg-advance" disabled={couponBusy}>Review order →</button>
      </div>
      {step > 1 && delivery && <section className="pg-review-address">
        <div><strong>Delivering to {delivery.name}</strong>
          {!locked && <button type="button" onClick={() => go(1)}>Change</button>}
        </div>
        <p>{delivery.address}</p><small>{delivery.phone}</small>
      </section>}
      {step === 2 && <>
        <section className="pg-review-items">
          {items.map(item => <article key={item.id ?? item.variant_id}>
            {item.image && <img src={item.image} alt="" />}
            <div><strong>{itemName(item)}</strong>
              <p>{itemVariant(item) && itemVariant(item) + ' · '}Qty {item.quantity}</p>
              <b>{money(item.price * item.quantity)}</b> {Number(item.mrp) > Number(item.price) && <s>{money(item.mrp * item.quantity)}</s>}
            </div>
          </article>)}
          <Link href="/cart/">Edit items or quantities →</Link>
        </section>
        <p className="pg-ck-note">Check your delivery details and apply any coupons before payment. <Link href="/return-policy/">Return policy</Link></p>
        {delivery.cartKey !== cartKey && <p role="alert">Your cart changed. Review your address again.</p>}
        <button className="pg-btn-primary pg-wide pg-advance" disabled={couponBusy} onClick={() => go(delivery.cartKey === cartKey ? 3 : 1)}>
          {delivery.cartKey === cartKey ? 'Continue to payment' : 'Review address'} →
          {!repricing && methodQuote?.total != null && <span> · {money(methodQuote.total)}</span>}
        </button>
      </>}
      {step === 3 && <>
      {!locked && <button className="pg-ck-link" onClick={() => go(2)}>‹ Review items</button>}
      <AccStep n={3} title="Payment" open>
        <details className="pg-pay-options">
          <summary>Payment methods on PayU</summary>
          <p><strong>UPI</strong> · Choose your UPI app on PayU.</p>
          <p><strong>Credit or debit card</strong> · Enter card details only on the payment page.</p>
          <p><strong>Net banking</strong> · Select a participating bank.</p>
          <small>Availability is confirmed by PayU. Saved cards and instalments depend on your payment provider.</small>
        </details>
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
          {paymentMode === 'cod'
            ? 'Keep the order total ready to pay at delivery.'
            : gateway.data?.mode === 'test'
              ? 'Online payments are in test mode.'
              : 'Review your address and total before placing the order. Online payment follows on PayU.'}
        </p>
        {error && (
          <p role="alert" className="next-error">
            {error}
          </p>
        )}
        {!checkoutOrder && !repriceError && methodQuote?.total != null && !repricing && (
          <div className="pg-pay-review" aria-live="polite">
            <span>{paymentMode === 'cod' ? 'Due on delivery' : 'Online payment total'}</span>
            <strong>{money(methodQuote.total)}</strong>
          </div>
        )}
        {!checkoutOrder && (
          <button
            type="submit"
            form="checkout-delivery-form"
            className="pg-btn-primary pg-wide"
            disabled={
              busy || repricing || !!repriceError ||
              couponBusy ||
              (paymentMode === 'cod'
                ? !gateway.data?.cod_enabled
                : !gateway.data?.configured)
            }
          >
            {busy ? 'Preparing your order…' : paymentMode === 'cod' ? 'Review COD order' : 'Place order & continue to PayU'}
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
      <dialog ref={confirmCOD} className="pg-sheet" aria-label="Confirm cash on delivery">
        <h2>Confirm cash on delivery</h2>
        <p>Pay {methodQuote?.total != null ? money(methodQuote.total) : 'the order total'} when your order arrives.</p>
        <strong>{delivery?.name}</strong>
        <p>{delivery?.address}</p>
        <div className="pg-sheet-actions">
          <button type="button" className="pg-btn-outline" onClick={() => confirmCOD.current.close()}>Cancel</button>
          <button className="pg-btn-primary" type="submit" form="checkout-delivery-form" value="confirm-cod" disabled={busy || couponBusy || repricing || !!repriceError}>Confirm order</button>
        </div>
      </dialog>
      </>}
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
      <section className="container next-panel pg-payment-return">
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
  background: ['var(--pg-blue)', 'var(--pg-orange)', '#2e7d32', 'var(--pg-badge)'][
    n % 4
  ],
  animationDelay: `${(n % 6) * 0.12}s`,
}));
export function ThankYou() {
  const query = useSearchParams();
  const { session } = useStore();
  const [reference, setReference] = useState('');
  const [verified, setVerified] = useState(false);
  const cod = query.get('payment_method') === 'cod';
  const id = query.get('order_id');
  const history = useResource(verified && session && !session.seller ? '/orders/customer/history/?page=1&page_size=24' : null);
  const placed = itemsOf(history.data).find(order => String(order.id) === id);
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
          <h1>{verified ? 'Thanks for shopping with us!' : 'Check your order status'}</h1>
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
                  <dt>Payment method</dt>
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
          {verified && placed && <Receipt order={placed} />}
          <div className="pg-done-actions">
            <Link className="pg-btn-primary" href={verified && placed ? "/my-order-history/?order=" + encodeURIComponent(id) : "/my-order-history/"}>
              Track order
            </Link>
            <Link className="pg-btn-outline" href="/">
              Continue shopping
            </Link>
          </div>
          <p className="pg-ck-note">Keep your OTP and PIN private. <Link href="/help-center/">Get help with your order →</Link></p>
        </div>
      </section>
    </AuthGate>
  );
}
