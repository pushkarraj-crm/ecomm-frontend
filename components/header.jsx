'use client';
import Link from 'next/link';
import { useEffect, useRef } from 'react';
import { SELLER_APP_URL, itemsOf } from '@/lib/api.mjs';
import { useResource, useStore } from './store-provider';
import ThemeToggle from './theme-toggle';
import MarketIcon from './market-icon';
import SearchSuggestions from './search-suggestions';
import ProfileMenu from './profile-menu';
import CategoryNavbar from './category-navbar';
export default function Header() {
  const header = useRef(null);
  function closeMenus() {
    header.current?.querySelectorAll('details[open]').forEach((menu) => {
      menu.open = false;
    });
  }
  useEffect(() => {
    function outside(e) {
      if (!header.current?.contains(e.target)) closeMenus();
    }
    function escape(e) {
      if (e.key === 'Escape') {
        const active = header.current?.querySelector('details[open] summary');
        closeMenus();
        active?.focus();
      }
    }
    document.addEventListener('click', outside);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('click', outside);
      document.removeEventListener('keydown', escape);
    };
  }, []);
  const { session, cartCount: count, codEnabled } = useStore();
  const categories = useResource('/products/categories/', { public: true });
  const list = itemsOf(categories.data);
  return (
    <>
      <header
        className="market-header pg-header"
        ref={header}
        onClick={(e) => {
          if (e.target.closest('a')) closeMenus();
        }}
      >
        <div className="pg-util">
          <div>
            <span>🚚 Free delivery</span>
            {codEnabled && <span>💵 Cash on Delivery</span>}
          </div>
          <nav aria-label="Quick links">
            <a href={SELLER_APP_URL + '/login'} target="_blank" rel="noopener noreferrer">
              Seller login<span className="visually-hidden"> (opens in a new tab)</span>
            </a>
            <a
              href={SELLER_APP_URL + '/signup'}
              target="_blank"
              rel="noopener noreferrer"
            >
              Sell on Prigamart
              <span className="visually-hidden"> (opens in a new tab)</span>
            </a>
            <Link href="/my-order-history/">Track order</Link>
            <Link href="/help-center/">Help</Link>
          </nav>
        </div>
        <div className="pg-main">
          <Link href="/" className="pg-logo" aria-label="Prigamart home">
            <img src="/brand/logo.png" alt="Prigamart" width="192" height="40" />
          </Link>
          <SearchSuggestions categories={list} />
          <div className="pg-actions">
            <ThemeToggle />
            <ProfileMenu key={session?.email || 'guest'} />
            <Link className="pg-action" href="/wishlist/" aria-label="Wishlist">
              <MarketIcon name="heart" size={22} />
              <span className="pg-lbl">Wishlist</span>
            </Link>
            <Link
              className="pg-action"
              href="/cart/"
              aria-label={`Cart, ${count} ${count === 1 ? 'item' : 'items'}`}
            >
              <span className="pg-cart-icon">
                <MarketIcon name="cart" size={24} />
                <span className="pg-badge">{count}</span>
              </span>
              <span className="pg-lbl">Cart</span>
            </Link>
          </div>
        </div>
      </header>
      <div className="pg-header pg-r3">
        <Link className="pg-all" href="/home/categories/">
          ☰ All categories
        </Link>
        <CategoryNavbar
          categories={list}
        />
      </div>
    </>
  );
}
