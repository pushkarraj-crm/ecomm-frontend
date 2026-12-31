'use client';

import Link from 'next/link';
import { useState } from 'react';
import { request } from '@/lib/api.mjs';
import { useResource, useStore } from './store-provider';
import MarketIcon from './market-icon';
import styles from './digital-shop.module.css';

function Follow({ path, url, shop }) {
  const { session, notify } = useStore();
  const customer = session && !session.seller;
  const { data, reload, error } = useResource(path, { enabled: !!customer });
  const [busy, setBusy] = useState(false);
  async function toggle() {
    setBusy(true);
    try {
      await request(path, { method: data.following ? 'DELETE' : 'PUT' });
      reload();
    } catch (e) {
      notify(e.message, true);
    } finally {
      setBusy(false);
    }
  }
  return <>
    <span>{(customer ? data?.followers ?? shop.followers : shop.followers).toLocaleString('en-IN')} followers</span>
    {!session ? <Link href={'/signin/?next=' + encodeURIComponent(url)}>+ Follow</Link>
      : customer && (error ? <button onClick={reload}>Retry follow status</button>
        : <button disabled={busy || !data} aria-pressed={!!data?.following} onClick={toggle}>
          {data?.following ? '✓ Following' : '+ Follow'}
        </button>)}
  </>;
}

function Ratings({ shop }) {
  if (!shop?.review_count) return <p>{shop ? 'No ratings yet' : 'Ratings unavailable'}</p>;
  return <div className={styles.ratings}>
    <div>
      <h2>{shop.rating.toFixed(1)} ★ · {shop.review_count} product ratings</h2>
      {[5,4,3,2,1].map(stars => <div className={styles.bar} key={stars}>
        {stars} ★ <progress max={shop.review_count} value={shop.breakdown[stars] || 0} /> {shop.breakdown[stars] || 0}
      </div>)}
    </div>
    <div>
      <h2>Latest customer reviews</h2>
      {!shop.reviews.length && <p>No written reviews yet</p>}
      {shop.reviews.map(review => <article key={review.id}>
        <strong>{review.rating} ★ · {review.product__name}</strong>
        <p>{review.comment}</p>
      </article>)}
    </div>
  </div>;
}

export default function DigitalShop({ sellerId, tab }) {
  const { notify } = useStore();
  const path = `/products/shops/${sellerId}/`;
  const url = `/shop/?seller=${sellerId}`;
  const { data: shop, error, reload } = useResource(path, { public: true });
  const fallback = useResource(error ? `/products/?seller=${sellerId}&page=1&page_size=1` : null, { public: true });
  const seller = shop || fallback.data?.results?.[0]?.seller;
  const name = seller?.store_name || 'Digital Shop';
  const joined = shop?.joined_on && new Date(shop.joined_on).toLocaleDateString('en-IN', { month:'short', year:'numeric' });
  async function share(action) {
    const link = new URL(url, window.location.origin).href;
    if (action === 'whatsapp') {
      window.open('https://wa.me/?text=' + encodeURIComponent(name + ' ' + link), '_blank', 'noopener,noreferrer');
      return;
    }
    try {
      if (action === 'share' && navigator.share) await navigator.share({ title: name, url: link });
      else {
        await navigator.clipboard.writeText(link);
        notify('Shop link copied');
      }
    } catch (e) {
      if (e.name !== 'AbortError') notify('Could not share. Copy the shop URL from your browser.', true);
    }
  }
  return <section className={styles.shop} aria-label="Digital Shop">
    <header>
      <div className={styles.identity}>
        <MarketIcon name="store" size={32} />
        <div><small>DIGITAL SHOP</small><h1>{name}</h1>
          {joined && <span>On Prigamart since {joined}</span>}
        </div>
      </div>
      <div className={styles.actions}>
        {shop && <Follow path={path + 'follow/'} url={url} shop={shop} />}
        <button onClick={() => share('share')}>Share</button>
        <button onClick={() => share('copy')}>Copy link</button>
        <button onClick={() => share('whatsapp')}>WhatsApp</button>
      </div>
    </header>
    {shop && <div className={styles.stats}>
      <span>{shop.active_listings} products</span>
      <span>{shop.review_count ? shop.rating.toFixed(1) + ' ★ (' + shop.review_count + ')' : 'No ratings yet'}</span>
      {shop.gst_verified && <span>✓ GST verified</span>}
    </div>}
    {error && <p role="status">Shop profile unavailable. <button onClick={reload}>Retry</button></p>}
    <nav aria-label="Shop sections">
      {['products','about','ratings'].map(key => <Link key={key} aria-current={key === tab ? 'page' : undefined}
        href={key === 'products' ? url : url + '&view=' + key}>{key}</Link>)}
    </nav>
    {tab !== 'products' && !shop && !error && <p>Loading shop…</p>}
    {tab === 'about' && seller && <div className={styles.about}>
      <div><h2>About {name}</h2>
        <p>{seller.about || 'This seller hasn’t added a shop description yet.'}</p>
      </div>
      <div><h2>Business details</h2>
        <p>Shop name · {name}</p>
        {shop?.business_type && <p>Business type · {shop.business_type}</p>}
        {joined && <p>Joined · {joined}</p>}
        {shop?.masked_gst && <p>GSTIN · {shop.masked_gst}</p>}
        <Link href={url}>Visit Digital Shop ↗</Link>
      </div>
    </div>}
    {tab === 'ratings' && (shop || error) && <Ratings shop={shop} />}
    <footer>
      <Link href="/help-center/">Customer support & report shop</Link>
      <Link href="/return-policy/">Returns</Link>
      <Link href="/terms-policy/">Terms</Link>
      <Link href="/privacy-policy/">Privacy</Link>
    </footer>
  </section>;
}
