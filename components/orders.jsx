'use client';
import { ReviewUpload } from './review-media';
import { reviewBody, reviewMedia } from '@/lib/review-media.mjs';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { createContext, useContext, useRef, useState } from 'react';
import { addressText, itemsOf, media, productImages, money, request } from '@/lib/api.mjs';
import { productUrl } from '@/lib/product-url.mjs';
import { reviewState, matchingOrderProduct, orderProductId, orderVariant, matchesOrder, orderItemName, orderItems, orderPaymentLabel, orderStage, shipmentStage } from '@/lib/order-view.mjs';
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

function useOrderProduct(item, needImage = false) {
  const id = orderProductId(item);
  const name = orderItemName(item);
  const search = !id && name !== 'Product';
  const path = search ? '/products/?search=' + encodeURIComponent(name) + '&page_size=10'
    : id && needImage ? '/products/' + id + '/' : null;
  const { data, loading } = useResource(path, { public: true });
  const product = search ? matchingOrderProduct(item, itemsOf(data))
    : data && String(data.id) === id ? data : item.product;
  return { product, productId: id || orderProductId({ product }), loading };
}

function OrderedProduct({ item = {}, details = false }) {
  const [failed, setFailed] = useState([]);
  const name = orderItemName(item);
  const image = item.image || item.product_image || item.image_url || item.variant?.image || item.thumbnail;
  const snapshot = media(image?.image || image?.url || image);
  const direct = snapshot && !failed.includes(snapshot);
  const { product, productId } = useOrderProduct(item, !direct);
  const variant = orderVariant(item, product);
  const photos = product ? [...(variant ? productImages(product, variant) : []), ...productImages(product)] : [];
  const src = direct ? snapshot : photos.find(url => !failed.includes(url));
  const photo = <span className={styles.photo}>
    {src ? <img alt="" src={src} loading="lazy" onError={() => setFailed(prev => [...prev, src])} />
      : <MarketIcon name="bag" size={28} />}
  </span>;
  if (!details) return photo;
  const content = <>{photo}<div><strong>{name}</strong>
    <small>{[item.variant_label || [item.color, item.size].filter(Boolean).join(' / '), item.quantity && 'Qty ' + item.quantity].filter(Boolean).join(' · ')}</small>
  </div></>;
  return productId
    ? <Link className={styles.product} href={productUrl({id: productId, name, slug: product?.slug || item.product_slug})}>{content}</Link>
    : <div className={styles.product}>{content}</div>;
}

const labels = ['Terrible', 'Bad', 'Okay', 'Good', 'Great'];
const aspects = ['Quality', 'Design', 'Size & fit', 'Value for money'];
const ReviewContext = createContext(null);

function ReviewsProvider({ children }) {
  const { data } = useResource('/products/review/');
  const [submitted, setSubmitted] = useState({});
  const ratings = Object.fromEntries(itemsOf(data).map(r => [r.product_id, Number(r.rating)]));
  return <ReviewContext.Provider value={{ ratings: {...ratings, ...submitted}, setSubmitted }}>
    {children}
  </ReviewContext.Provider>;
}

function Stars({ title, value, choose, large = false }) {
  return <div role="group" aria-label={title} className={large ? styles.scale : styles.stars}>
    {labels.map((label, i) => <button key={label} type="button" disabled={!choose}
      aria-label={title + ', ' + (i+1) + ' of 5, ' + label}
      aria-pressed={value === i+1} onClick={() => choose(i+1)}>
      <svg viewBox="0 0 24 24" aria-hidden="true" data-lit={i < value}>
        <path d="M12 2 15 8.3 22 9.3 17 14.2 18.2 21.3 12 18 5.8 21.3 7 14.2 2 9.3 9 8.3Z" />
      </svg>
      {large && <span>{label}</span>}
    </button>)}
  </div>;
}

function Rating({ item, part, showName, details }) {
  const state = reviewState(part);
  if (state === 'hidden') return null;
  if (state === 'ready') return <ProductReview item={item} delivered={part.delivered_at} showName={showName} details={details} />;
  return <section className={styles.rating} aria-label={'Review ' + orderItemName(item)}>
    {showName && <small>{orderItemName(item)}</small>}
    <div><strong>Rate &amp; Review</strong><Stars title="Rating available after delivery" value={0} /></div>
    <small>Available after delivery</small>
  </section>;
}

function ProductReview({ item, delivered, showName, details }) {
  const { ratings, setSubmitted } = useContext(ReviewContext);
  const dialog = useRef(null);
  const [opened, setOpened] = useState(false);
  const [stars, setStars] = useState(0);
  const [file, setFile] = useState(null);
  const [scores, setScores] = useState({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const { productId: id, loading } = useOrderProduct(item);
  const name = orderItemName(item);
  if (!id) return <section className={styles.rating}>
    <strong>Rate &amp; Review</strong>
    <small>{loading ? 'Finding product…' : 'We could not identify this product. Please contact support.'}</small>
  </section>;
  const saved = ratings[id];
  function open(value) {
    setOpened(true);
    setStars(value);
    setError('');
    dialog.current.showModal();
    dialog.current.scrollTop = 0;
  }
  async function submit(event) {
    event.preventDefault();
    if (busy || !stars) return;
    const text = new FormData(event.currentTarget).get('comment').trim();
    if (!text) return setError('Please write a few words about the product.');
    const breakdown = aspects.filter(key => scores[key]).map(key => key + ' ' + scores[key] + '/5');
    const comment = [text, breakdown.join(' · ')].filter(Boolean).join('\n\n');
    setError('');
    setBusy(true);
    try {
      const endpoint = '/products/review/';
      let schema;
      if (file) {
        const options = await request(endpoint, {method: 'OPTIONS'}).catch(e => {
          if (e.status && e.status !== 405) throw e;
        });
        schema = options?.actions?.POST;
      }
      const body = reviewBody({product_id: Number(id), rating: stars, comment}, file, schema);
      const result = await request(endpoint, {method: 'POST', body});
      if (file && !reviewMedia(result)) {
        const list = await request(endpoint).catch(() => null);
        const record = itemsOf(list).find(r => String(r.product_id) === id && r.comment === comment);
        if (!reviewMedia(record)) setError('Review submitted. Attachment upload could not be confirmed. Check My Reviews before trying again.');
      }
      setFile(null);
      dialog.current.close();
      setSubmitted(prev => ({...prev, [id]: stars}));
    } catch (e) { setError(e.message || 'Please try again.'); }
    finally { setBusy(false); }
  }
  return <section className={styles.rating} aria-label={'Review ' + name}>
    {details && <strong>Rate your experience</strong>}
    {showName && <small>{name}</small>}
    {saved ? <div role="status"><strong>Your rating · {saved}/5</strong>
      <Link href={productUrl({id, name})}>View product →</Link></div> :
    <div>
      <Stars title="Product rating" value={stars} choose={open} />
      <button className={styles.write} onClick={() => open(stars)}>Write review</button>
    </div>}
    {saved && error && <p role="status">{error}</p>}
    <dialog ref={dialog} aria-label="Share your experience" className={styles.review}
      onCancel={event => { if (busy) event.preventDefault(); }}>
      <form onSubmit={submit}>
        <header><h2>Share your experience</h2>
          <button type="button" aria-label="Close review" disabled={busy} onClick={() => dialog.current.close()}>×</button>
        </header>
        <div className={styles.reviewItem}>
          {opened && <OrderedProduct item={item} />}
          <div><strong>{name}</strong><small>{date(delivered) ? 'Delivered on ' + date(delivered) : item.variant_label}</small></div>
        </div>
        <fieldset disabled={busy}>
          <legend>How was the product?</legend>
          <Stars large title="Overall rating" value={stars} choose={setStars} />
          <ReviewUpload file={file} change={setFile} />
          <details open>
            <summary>{stars && stars < 3 ? 'What went wrong?' : 'Rate the details'} (optional)</summary>
            {aspects.map(key => <div key={key}>{key}
              <Stars title={key} value={scores[key]} choose={n => setScores(prev => ({...prev, [key]: prev[key] === n ? 0 : n}))} />
            </div>)}
            <small>These scores appear in your public review. Tap a selected star to clear it.</small>
          </details>
          <label>Tell us more
            <textarea name="comment" required maxLength={900} rows={4} placeholder="What worked well? What would you change?" />
          </label>
        </fieldset>
        {error && <p role="alert">{error}</p>}
        <footer><button type="submit" disabled={busy || !stars}>{busy ? 'Submitting…' : 'Submit review'}</button></footer>
      </form>
    </dialog>
  </section>;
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
      return <div key={item.id ?? index}>
        <OrderedProduct item={item} details />
        <Rating details item={item} part={part} />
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
  const parts = order.seller_orders?.length ? order.seller_orders : [{...order,status:orderStage(order)}];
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
              const parts = order.seller_orders?.length ? order.seller_orders : [{...order, status: stage}];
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
              {parts.map((part, i) =>
                (part.items || []).map((item, j) => <Rating key={(part.id ?? i) + '-' + (item.id ?? j)}
                  item={item} part={part} showName={items.length > 1} />))}
              </div>;
            })}
          </>}
          {(resource.data?.previous || resource.data?.next) && <Pager page={page} previous={resource.data.previous} next={resource.data.next} change={n => router.push(base + '?page=' + n)} />}
        </>}
    </div>
  </section>;
}

export default function Orders() {
  return <AuthGate><ReviewsProvider><History /></ReviewsProvider></AuthGate>;
}
