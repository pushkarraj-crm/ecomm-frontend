'use client';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { addressText, itemsOf, media, productImages, money, request } from '@/lib/api.mjs';
import { productUrl } from '@/lib/product-url.mjs';
import { orderProductId, orderVariant, matchesOrder, orderItemName, orderItems, orderPaymentLabel, orderStage, shipmentStage } from '@/lib/order-view.mjs';
import { refundHeadline } from '@/lib/refunds.mjs';
import { useResource } from './store-provider';
import { AuthGate, Loading, ErrorState, Empty, Pager } from './ui';
import MarketIcon from './market-icon';
import { OrderTools } from './order-tools';
import OrderActions from './order-actions';
import ProductFeed from './product-feed';
import styles from './orders.module.css';

const base = '/my-order-history/';
const reference = (order) => String(order.id ?? order.order_number);
const label = (value) => String(value).replaceAll('_', ' ');
const stages = [
  ['pending','Order received','created_at'],
  ['accepted','Accepted','accepted_at'],
  ['shipped','Shipped','shipped_at'],
  ['out_for_delivery','Out for delivery','out_for_delivery_at'],
  ['delivered','Delivered','delivered_at'],
];

function date(value) {
  if (!value || !Number.isFinite(Date.parse(value))) return '';
  return new Date(value).toLocaleDateString('en-IN', { day:'numeric', month:'short', year:'numeric' });
}

function OrderedProduct({ item = {}, details = false }) {
  const [failed, setFailed] = useState([]);
  const id = orderProductId(item);
  const name = orderItemName(item);
  const image = item.image || item.product_image || item.image_url || item.variant?.image || item.thumbnail;
  const snapshot = media(image?.image || image?.url || image);
  const direct = snapshot && !failed.includes(snapshot);
  const search = !id && name !== 'Product';
  const path = search ? '/products/?search=' + encodeURIComponent(name) + '&page_size=10'
    : id && !direct ? '/products/' + id + '/' : null;
  const { data } = useResource(path, { public: true });
  const matches = search && data ? itemsOf(data).filter(p => p.name === name) : [];
  const product = search ? (matches.length === 1 ? matches[0] : null)
    : data && String(data.id) === id ? data : item.product;
  const variant = orderVariant(item, product);
  const photos = product ? [...(variant ? productImages(product, variant) : []), ...productImages(product)] : [];
  const src = direct ? snapshot : photos.find(url => !failed.includes(url));
  const photo = <span className={styles.photo}>
    {src ? <img alt="" src={src} loading="lazy" onError={() => setFailed(prev => [...prev, src])} />
      : <MarketIcon name="bag" size={28} />}
  </span>;
  if (!details) return photo;
  const productId = id || orderProductId({ product });
  const content = <>{photo}<div><strong>{name}</strong>
    <small>{[item.variant_label || [item.color, item.size].filter(Boolean).join(' / '), item.quantity && 'Qty ' + item.quantity].filter(Boolean).join(' · ')}</small>
  </div></>;
  return productId
    ? <Link className={styles.product} href={productUrl({id: productId, name, slug: product?.slug || item.product_slug})}>{content}</Link>
    : <div className={styles.product}>{content}</div>;
}

function Rating({ productId, name }) {
  const [stars, setStars] = useState(0);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');
  async function submit(event) {
    event.preventDefault();
    if (busy || !stars) return;
    const comment = new FormData(event.currentTarget).get('comment').trim();
    if (!comment) return setError('Please add a review.');
    setBusy(true);
    try {
      await request('/products/review/', { method: 'POST', body: { product_id: Number(productId), rating: stars, comment } });
      setDone(true);
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }
  if (done) return <p role="status">Thank you for your review.</p>;
  return <form className={styles.rating} onSubmit={submit}>
    <div><strong>{name ? 'Rate · ' + name : 'Rate product'}</strong><div>
      {[1,2,3,4,5].map(n => <button key={n} type="button" disabled={busy} onClick={() => setStars(n)}
        aria-label={n + ' out of 5 stars'} aria-pressed={stars === n}>{stars >= n ? '★' : '☆'}</button>)}
    </div></div>
    {stars > 0 && <>
      <textarea name="comment" aria-label="Your review" placeholder="What did you think of this product?" maxLength={2000} required />
      {error && <p role="alert">{error}</p>}
      <button className="pg-btn-primary" disabled={busy}>{busy ? 'Submitting…' : 'Submit review'}</button>
    </>}
  </form>;
}

function Shipment({ part, order, reload }) {
  const stage = shipmentStage(part);
  const cancelled = ['cancelled','canceled'].includes(stage);
  const history = cancelled ? [stages[0], ...stages.slice(1).filter(([, ,field]) => part[field]), [stage,'Cancelled','cancelled_at']] : stages;
  const current = history.findIndex(([key]) => key === stage);
  return <article className={styles.card}>
    <div className={styles.line}>
      <strong className={styles.badge} data-stage={stage}>{label(stage)}</strong>
      <small>{part.seller_store_name || part.store_name}</small>
    </div>
    {(part.items || []).map((item, index) => {
      const id = orderProductId(item);
      return <div key={item.id ?? index}>
        <OrderedProduct item={item} details />
        {stage === 'delivered' && /^[1-9]\d*$/.test(id) && <Rating productId={id} />}
      </div>;
    })}
    {current >= 0 && <details className={styles.timeline} open>
      <summary>Delivery updates</summary>
      <ol>{history.map(([key,title,field], i) =>
        <li key={key} data-complete={i <= current} aria-current={current === i ? 'step' : undefined}>
          {title}<small>{date(part[field] || (i === 0 && order.created_at)) || (key === 'delivered' && part.estimated_delivery_date ? 'Expected ' + date(part.estimated_delivery_date) : '')}</small>
        </li>)}</ol>
    </details>}
    {cancelled && part.cancel_reason && <p>{part.cancel_reason}</p>}
    {part.return_window_end && <p>Return window · {date(part.return_window_end)}</p>}
    {part.id != null && <OrderActions shipment={{...part, payment_method: part.payment_method || order.payment_method}} paid={['paid','partially_refunded'].includes(order.status)} onReload={reload} />}
  </article>;
}

function Details({ order, reload }) {
  const [copied,setCopied] = useState('');
  const destination = order.shipping_address || order.delivery_address || order.address;
  const address = typeof destination === 'object' && destination ? addressText(destination) : destination;
  const recipient = [order.customer_name || destination?.name, order.phone || destination?.mobile_number].filter(Boolean).join(' · ');
  const number = order.order_number || order.id;
  const parts = order.seller_orders?.length ? order.seller_orders : [{items:order.items,status:orderStage(order)}];
  return <>
    <div className={styles.number}>
      <div><strong>Order #{number}</strong><small>{date(order.created_at)}</small></div>
      <button onClick={async () => {
        try { await navigator.clipboard.writeText(String(number)); setCopied('Copied'); }
        catch { setCopied('Select ID to copy'); }
      }}>{copied || 'Copy ID'}</button>
    </div>
    <OrderTools order={order} />
    <div className={styles.layout}>
      <div>{parts.map((part,i) => <Shipment key={part.id ?? i} part={part} order={order} reload={reload} />)}</div>
      <aside>
        {(address || recipient) && <details className={styles.card} open>
          <summary>Delivery details</summary>
          {typeof address === 'string' && <p>{address}</p>}
          {recipient && <p>{recipient}</p>}
        </details>}
        <details className={styles.card} open>
          <summary>Price details</summary>
          <dl>
            {order.listing_price != null && <div><dt>Listing price</dt><dd>{money(order.listing_price)}</dd></div>}
            {order.total_fees != null && <div><dt>Total fees</dt><dd>{money(order.total_fees)}</dd></div>}
            {order.subtotal != null && <div><dt>Subtotal</dt><dd>{money(order.subtotal)}</dd></div>}
            {order.discount_amount > 0 && <div><dt>Discount {order.coupon_code}</dt><dd>−{money(order.discount_amount)}</dd></div>}
            {order.shipping_charge != null && <div><dt>Delivery</dt><dd>{money(order.shipping_charge)}</dd></div>}
            <div><dt>Order total</dt><dd>{order.total_amount == null ? '—' : money(order.total_amount)}</dd></div>
          </dl>
          <p>{orderPaymentLabel(order)}</p>
          {order.discount_amount > 0 && <p className="pg-green">You saved {money(order.discount_amount)}</p>}
        </details>
        <Link className={styles.help} href="/return-policy/">Return policy →</Link>
      </aside>
    </div>
    <ProductFeed title="More products to explore" pageSize={8} />
  </>;
}

function History() {
  const query = useSearchParams();
  const router = useRouter();
  const page = /^[1-9]\d{0,5}$/.test(query.get('page')) ? Number(query.get('page')) : 1;
  const selected = query.get('order');
  const [search,setSearch] = useState('');
  const [filter,setFilter] = useState('All');
  const resource = useResource('/orders/customer/history/?page=' + page + '&page_size=24');
  const orders = itemsOf(resource.data);
  const active = orders.find(o => reference(o) === selected);
  const listUrl = page === 1 ? base : base + '?page=' + page;
  const matches = orders.filter(o => matchesOrder(o, search, filter));
  return <section className={styles.page}>
    <div className={styles.wrap}>
      <header className={styles.title}>
        <Link aria-label={selected ? 'Back to orders' : 'My account'} href={selected ? listUrl : '/account/'}>←</Link>
        <h1>{selected ? 'Order details' : 'My orders'}</h1>
        <Link href="/help-center/"><MarketIcon name="headphones" size={17} /> Help</Link>
      </header>
      {resource.loading ? <Loading /> : resource.error ? <ErrorState error={resource.error} retry={resource.reload} /> :
        selected ? active ? <Details key={selected} order={active} reload={resource.reload} /> :
        <div className={styles.card}>Order not found on this page. <Link href={listUrl}>View orders</Link></div> :
        <>
          <Link className={styles.banner} href="/account/coupons/">
            <span><strong>My coupons</strong><small>Explore offers for your next order →</small></span>
            <MarketIcon name="ticket" size={46} />
          </Link>
          {!orders.length ? <Empty title="No orders yet" /> : <>
            <label className={styles.search}>
              <MarketIcon name="search" size={20} />
              <input type="search" aria-label="Search orders on this page" placeholder="Order number or product" value={search} onChange={e=>setSearch(e.target.value)} />
            </label>
            <div className={styles.filters}>
              {['All','Active','Delivered','Cancelled','Refunds'].map(f =>
                <button key={f} aria-pressed={filter === f} onClick={() => setFilter(f)}>{f}</button>)}
            </div>
            {(resource.data?.previous || resource.data?.next) && <small>Search and filters apply to page {page}.</small>}
            {!matches.length && <div className={styles.card}>No matching orders. <button onClick={()=>{setFilter('All');setSearch('');}}>Clear filters</button></div>}
            {matches.map(order => {
              const items = orderItems(order);
              const stage = orderStage(order);
              const refund = order.seller_orders?.find(part=>part.refund_status)?.refund_status;
              const delivered = order.seller_orders?.find(part => part.status === 'delivered');
              const reviewItem = delivered?.items?.[0];
              const reviewId = reviewItem && orderProductId(reviewItem);
              return <div key={reference(order)} className={styles.entry}><Link className={styles.row} key={reference(order)} href={base + '?page=' + page + '&order=' + encodeURIComponent(reference(order))}>
                <OrderedProduct item={items[0]} />
                <div>
                  <span className={styles.badge} data-stage={stage}>{label(stage)}</span>
                  <strong>{items.length ? orderItemName(items[0]) : 'Order #' + (order.order_number || order.id)}</strong>
                  <small>{[date(order.created_at), items.length > 1 && '+' + (items.length - 1) + ' more'].filter(Boolean).join(' · ')}</small>
                  {refund && <small>Refund · {refundHeadline(refund)} {refund.amount != null && money(refund.amount)}</small>}
                </div>
                <b>{order.total_amount == null ? '—' : money(order.total_amount)}</b><span aria-hidden="true">›</span>
              </Link>
              {reviewItem && /^[1-9]\d*$/.test(reviewId) && <Rating productId={reviewId} name={orderItemName(reviewItem)} />}
              </div>;
            })}
          </>}
          {(resource.data?.previous || resource.data?.next) && <Pager page={page} previous={resource.data.previous} next={resource.data.next} change={n => router.push(base + '?page=' + n)} />}
        </>}
    </div>
  </section>;
}

export default function Orders() {
  return <AuthGate><History /></AuthGate>;
}
