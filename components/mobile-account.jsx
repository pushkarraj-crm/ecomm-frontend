import { useState } from 'react';
import { recentViews, clearViews } from '@/lib/recent-views.mjs';
import { productUrl } from '@/lib/product-url.mjs';
import Link from 'next/link';
import { SELLER_APP_URL } from '@/lib/api.mjs';
import { ACCOUNT_GROUPS, accountHref, splitName } from '@/lib/account-sections.mjs';
import { useResource, useStore } from './store-provider';
import { LogoutButton } from './ui';
import MarketIcon from './market-icon';
import styles from './mobile-account.module.css';

const icons = {
  profile: 'user', addresses: 'pin', password: 'lock',
  refunds: 'returns', 'refund-details': 'card', reviews: 'star',
};
const support = [
  ['headphones', 'Help centre & tickets', '/help-center/'],
  ['returns', 'Return policy', '/return-policy/'],
  ['document', 'Terms & conditions', '/terms-policy/'],
  ['store', 'About Prigamart', '/about/'],
];
const signIn = (href) => '/signin/?next=' + encodeURIComponent(href);

function Group({ title, rows }) {
  return (
    <section>
      <h2>{title}</h2>
      <div className={styles.rows}>
        {rows.map(([icon, label, href]) => (
          <Link href={href} key={href}>
            <MarketIcon name={icon} size={19} />
            {label}
            <span aria-hidden="true">›</span>
          </Link>
        ))}
      </div>
    </section>
  );
}

export default function MobileAccount() {
  const { session, wishlist, cartCount, coupons } = useStore();
  const [recent, setRecent] = useState(recentViews);
  const signedIn = Boolean(session && !session.seller);
  const profile = useResource(signedIn ? '/customer/profile/' : null);
  const name = splitName(profile.data?.name || session?.name || '').first;
  const privateLink = (path) => signedIn ? path : signIn(path);
  const shortcuts = [
    ['bag', 'Orders', privateLink('/my-order-history/')],
    ['heart', 'Wishlist', '/wishlist/', wishlist.length],
    ['cart', 'Cart', '/cart/', cartCount],
    ['pin', 'Addresses', privateLink('/account/addresses/')],
  ];
  return (
    <div className={styles.page}>
      <header className={styles.hero}>
        <div className={styles.intro}>
          <span className={styles.avatar}>
            {signedIn && name ? name[0].toUpperCase() : <MarketIcon name="user" size={24} />}
          </span>
          <div>
            <small>My account</small>
            <h1>{signedIn ? (name ? 'Hi, ' + name : 'Welcome back') : 'Hi, Guest'}</h1>
          </div>
          <Link className={styles.help} href="/help-center/"><MarketIcon name="headphones" size={16} />Help</Link>
        </div>
        {signedIn ? (
          <Link className={styles.edit} href="/account/profile/">View & edit profile →</Link>
        ) : (
          <>
            <p>Sign in to track orders and save your addresses.</p>
            <div className={styles.actions}>
              <Link href="/signin/?next=%2Faccount%2F&source=menu">Sign in</Link>
              <Link href="/signup/?next=%2Faccount%2F&source=menu">Create account</Link>
            </div>
          </>
        )}
      </header>
      <nav className={styles.shortcuts} aria-label="Shopping shortcuts">
        {shortcuts.map(([icon, label, href, count]) => (
          <Link key={label} href={href}>
            <span><MarketIcon name={icon} />{count > 0 && <b>{count > 99 ? '99+' : count}</b>}</span>
            {label}
          </Link>
        ))}
      </nav>
      <Link className={styles.coupon} href={privateLink('/account/coupons/')}>
        <MarketIcon name="ticket" size={26} />
        <span><strong>My coupons</strong><small>{signedIn ? coupons.length ? coupons.length + ' offers to explore' : 'View available offers' : 'Sign in to see your offers'}</small></span>
        <MarketIcon name="arrow" size={19} />
      </Link>
      {recent.length > 0 && (
        <section>
          <div className={styles.recentTitle}>
            <h2>Recently viewed</h2>
            <button type="button" onClick={() => { clearViews(); setRecent([]); }}>Clear</button>
          </div>
          <div className={styles.recent}>
            {recent.map((product) => (
              <Link key={product.id} href={productUrl(product)}>
                <img src={product.image} alt="" loading="lazy" />
                <span>{product.name}</span>
              </Link>
            ))}
          </div>
        </section>
      )}
      {signedIn && ACCOUNT_GROUPS.map(({ title, items }) => {
        const rows = items.filter(({ slug }) => icons[slug] && slug !== 'addresses')
          .map((item) => [icons[item.slug], item.label, accountHref(item)]);
        return rows.length ? <Group key={title} title={title === 'My stuff' ? 'My activity' : title} rows={rows} /> : null;
      })}
      <Group title="Explore Prigamart" rows={[
        ['grid', 'Browse departments', '/home/categories/'],
        ['bag', 'Just arrived', '/shop/?sort=newest'],
        ['lock', 'Privacy & security', '/privacy-policy/'],
      ]} />
      <Group title="Help & policies" rows={support} />
      <a className={styles.seller} href={SELLER_APP_URL + '/signup'}><MarketIcon name="store" size={20} />Sell on Prigamart <span aria-hidden="true">↗</span></a>
      {signedIn && <LogoutButton className={styles.logout} />}
    </div>
  );
}
