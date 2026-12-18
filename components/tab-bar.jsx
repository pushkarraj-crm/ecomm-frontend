'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useStore } from './store-provider';
import MarketIcon from './market-icon';
const tabs = [
  ['/', 'Home', 'home'],
  ['/home/categories/', 'Categories', 'grid'],
  ['/wishlist/', 'Wishlist', 'heart'],
  ['/account/', 'Account', 'user'],
  ['/cart/', 'Cart', 'cart'],
];
const hidden = /^\/(cart|checkout-delivery-step-one|checkout|checkout-thankyou)\/?$/;
export default function TabBar() {
  const pathname = usePathname();
  const { cartCount: count } = useStore();
  if (hidden.test(pathname)) return null;
  return (
    <nav className="pg-tabbar" aria-label="Main">
      {tabs.map(([href, label, icon]) => {
        const on =
          href === '/'
            ? pathname === '/'
            : pathname === href.slice(0, -1) || pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={on ? 'page' : undefined}
            className={on ? 'on' : ''}
          >
            <span className="pg-tab-icon">
              <MarketIcon name={icon} size={23} />
              {icon === 'cart' && count > 0 && (
                <span className="pg-badge">{count > 99 ? '99+' : count}</span>
              )}
            </span>
            <span>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
