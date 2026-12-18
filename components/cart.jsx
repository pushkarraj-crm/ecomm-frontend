'use client';
import MarketIcon from './market-icon';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { money, quantityValue, request } from '@/lib/api.mjs';
import { discountPercent } from '@/lib/pricing.mjs';
import { awayText } from '@/lib/product-info.mjs';
import { useResource, useStore } from './store-provider';
import { ErrorState, Loading } from './ui';
import DeliveryCheck from './delivery-check';
import CheckoutSummary from './checkout-summary';
import {
  CouponBox,
  StepsBar,
  itemCount,
  itemName,
  itemVariant,
  useCoupon,
} from './checkout-parts';

const CHECKOUT = '/checkout-delivery-step-one/';

// Server cart for signed-in customers. Re-fetch whenever the store cart changes (guest-cart
// merge, add/remove, after an order) and trust this fetch once it has loaded; the store cart
// only fills in while it is loading.
export function useServerCart() {
  const resource = useResource('/cart/'),
    { cart } = useStore(),
    { reload } = resource,
    seen = useRef(cart);
  useEffect(() => {
    if (seen.current === cart) return;
    seen.current = cart;
    reload();
  }, [cart, reload]);
  const items = (resource.data ? resource.data.items || [] : cart?.items || []).map(
    (i) => ({
      ...i,
      mrp: i.original_price == null ? i.mrp : Number(i.original_price),
      seller: i.seller_store_name || i.seller,
    }),
  );
  return { ...resource, items };
}

function CartLine({ item, busy, onQuantity, onRemove, onSave }) {
  const off = discountPercent(item.price, item.mrp),
    qty = Number(item.quantity),
    max = Number(item.stock) || Infinity,
    name = itemName(item),
    variant = itemVariant(item);
  return (
    <article className="pg-ci">
      {item.image ? (
        <img src={item.image} alt="" width="96" height="110" />
      ) : (
        <div className="pg-ci-ph" aria-hidden="true" />
      )}
      <div>
        <h3>{name}</h3>
        {variant && <p className="pg-ci-sub">{variant}</p>}
        {item.seller && <p className="pg-ci-sub">Sold by {item.seller}</p>}
        {(item.seller_away_until || item.quality_blocked) && (
          <p className="pg-away" role="status">
            {awayText(item.seller_away_until) || 'Currently unavailable'}. Remove it to
            check out.
          </p>
        )}
        <p className="pg-ci-price">
          <b>{money(item.price)}</b>
          {off > 0 && (
            <>
              <s>{money(item.mrp)}</s>
              <em>{off}% off</em>
            </>
          )}
        </p>
        <div className="pg-ci-actions">
          <div className="pg-qty">
            <button
              type="button"
              aria-label={`Decrease quantity of ${name}`}
              disabled={busy || qty <= 1}
              onClick={() => onQuantity(qty - 1)}
            >
              −
            </button>
            <span aria-live="polite">{qty}</span>
            <button
              type="button"
              aria-label={`Increase quantity of ${name}`}
              disabled={busy || qty >= max}
              onClick={() => onQuantity(qty + 1)}
            >
              +
            </button>
          </div>
          {onSave && (
            <button type="button" disabled={busy} onClick={onSave}>
              Save for later
            </button>
          )}
          <button type="button" disabled={busy} onClick={onRemove}>
            Remove
          </button>
        </div>
      </div>
    </article>
  );
}

export function EmptyCart() {
  return (
    <section className="pg-ck container">
      <div className="pg-empty">
        <div className="pg-empty-art"><MarketIcon name="cart" size={38} /></div>
        <h1>Your cart is empty</h1>
        <p>Explore the catalog and find something you love.</p>
        <Link className="pg-btn-primary" href="/">
          Shop now
        </Link>
        <Link className="pg-cart-wish" href="/wishlist/">View wishlist →</Link>
      </div>
    </section>
  );
}

function CartLayout({ items, children, summary, coupon, quote, estimate = false }) {
  const total = items.reduce((n, i) => n + Number(i.price) * Number(i.quantity), 0),
    list = items.reduce(
      (n, i) => n + Math.max(Number(i.mrp) || 0, Number(i.price)) * Number(i.quantity),
      0,
    );
  if (!items.length) return <EmptyCart />;
  return (
    <section className="pg-ck container">
      <StepsBar at={1} />
      <div className="pg-page-intro">
        <div><h1>My cart</h1><p>{itemCount(items.reduce((sum, item) => sum + Number(item.quantity), 0))} · Review quantities before checkout</p></div>
        <Link href="/wishlist/">View wishlist →</Link>
      </div>
      <div className="pg-ck-grid">
        <div>
          <div className="pg-box pg-deliver">
            <DeliveryCheck compact />
          </div>
          <div className="pg-box">{children}</div>
          {coupon}
        </div>
        <aside className="pg-ck-side">{summary}</aside>
      </div>
      <div className="pg-cbar">
        <div>
          {estimate && <small>Estimated </small>}
          {list > total && <s>{money(list)}</s>}
          <b>{money(quote?.total ?? total)}</b>
          <button
            type="button"
            onClick={() =>
              document
                .getElementById('cart-price-details')
                ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
            }
          >
            View price details
          </button>
        </div>
        <Link className="pg-btn-primary" href={CHECKOUT}>
          Checkout
        </Link>
      </div>
    </section>
  );
}

const placeOrder = (
  <Link className="pg-btn-primary pg-sum-cta" href={CHECKOUT}>
    Checkout
  </Link>
);

function CartContent() {
  const resource = useServerCart(),
    { refreshCart, notify, wishlist, toggleWish } = useStore(),
    coupon = useCoupon();
  const [busy, setBusy] = useState(false);
  // Resolves true once the server accepted the change.
  async function mutate(path, method, body) {
    if (busy) return false;
    setBusy(true);
    let ok = false;
    try {
      await request(path, { method, body });
      ok = true;
      await refreshCart(); // the store cart change re-fetches this page's cart
      // the old preview no longer matches the cart; ask the server again
      if (coupon.quote) coupon.preview(coupon.quote.coupon_code);
    } catch (e) {
      notify(e.message, true);
      resource.reload();
    } finally {
      setBusy(false);
    }
    return ok;
  }
  if (resource.loading && !resource.items.length)
    return <Loading text="Loading your cart…" />;
  if (resource.error)
    return <ErrorState error={resource.error} retry={resource.reload} />;
  const items = resource.items;
  return (
    <CartLayout
      items={items}
      quote={coupon.quote}
      coupon={
        <div className="pg-box">
          <CouponBox state={coupon} locked={busy} />
        </div>
      }
      summary={
        <CheckoutSummary items={items} quote={coupon.quote} id="cart-price-details">
          {placeOrder}
        </CheckoutSummary>
      }
    >
      {items.map((i) => (
        <CartLine
          key={i.id}
          item={i}
          busy={busy}
          onQuantity={(q) => {
            try {
              mutate(`/cart/update/${encodeURIComponent(i.id)}/`, 'PATCH', {
                quantity: quantityValue(q),
              });
            } catch (error) {
              notify(error.message, true);
            }
          }}
          onRemove={() => mutate(`/cart/remove/${encodeURIComponent(i.id)}/`, 'DELETE')}
          onSave={
            i.product_id
              ? async () => {
                  if (!wishlist.includes(String(i.product_id)))
                    toggleWish(i.product_id);
                  if (
                    await mutate(`/cart/remove/${encodeURIComponent(i.id)}/`, 'DELETE')
                  )
                    notify('Saved for later in your wishlist.');
                }
              : undefined
          }
        />
      ))}
      <div className="pg-ci-foot">
        <button
          type="button"
          disabled={busy}
          onClick={() => mutate('/cart/clear/', 'DELETE')}
        >
          Clear cart
        </button>
      </div>
    </CartLayout>
  );
}

function GuestCart() {
  const { guestCart, updateGuestCart, wishlist, toggleWish, notify } = useStore();
  return (
    <CartLayout
      items={guestCart}
      estimate
      coupon={
        <p className="pg-box pg-coupon-note">Sign in at checkout to apply a coupon.</p>
      }
      summary={
        <CheckoutSummary items={guestCart} estimate id="cart-price-details">
          {placeOrder}
        </CheckoutSummary>
      }
    >
      {guestCart.map((i) => (
        <CartLine
          key={i.variant_id}
          item={i}
          onQuantity={(q) => updateGuestCart(i.variant_id, q)}
          onRemove={() => updateGuestCart(i.variant_id, 0)}
          onSave={
            i.product_id
              ? () => {
                  if (!wishlist.includes(String(i.product_id)))
                    toggleWish(i.product_id);
                  updateGuestCart(i.variant_id, 0);
                  notify('Saved for later in your wishlist.');
                }
              : undefined
          }
        />
      ))}
    </CartLayout>
  );
}

export default function Cart() {
  const { session, ready } = useStore();
  if (!ready) return <Loading text="Loading your cart…" />;
  return session && !session.seller ? <CartContent /> : <GuestCart />;
}
