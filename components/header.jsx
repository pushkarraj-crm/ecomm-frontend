'use client';
import Link from 'next/link';
import { useEffect, useRef } from 'react';
import { SELLER_APP_URL, itemsOf } from '@/lib/api.mjs';
import { useResource, useStore } from './store-provider';
import ThemeToggle from './theme-toggle';
import MarketIcon from './market-icon';
import SearchSuggestions from './search-suggestions';
import ProfileMenu from './profile-menu';
import { categoryIcon, categoryPhotos, homeCategoryShortcuts } from '@/lib/categories.mjs';
import { navbarCategories, visibleMenuItems } from '@/lib/category-menu.mjs';
import CategoryArt from './category-art';
import HorizontalScroll from './horizontal-scroll';
import { Loading, ErrorState } from './ui';
export default function Header() {
  const header = useRef(null);
  useEffect(() => {
    const root = document.documentElement;
    const observer = new ResizeObserver(([entry]) => {
      root.style.setProperty('--pg-header-height', entry.target.offsetHeight + 'px');
    });
    observer.observe(header.current);
    return () => {
      observer.disconnect();
      root.style.removeProperty('--pg-header-height');
    };
  }, []);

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
  const products = useResource('/products/?page=1&page_size=24&sort=newest', { public: true });
  const content = useResource('/products/store-content/', { public: true });
  const catalog = itemsOf(products.data);
  const topCategories = navbarCategories(list);
  const menuItems = [...topCategories, ...visibleMenuItems(homeCategoryShortcuts(catalog))];
  const known = categoryPhotos(topCategories, catalog);
  const highlightPhotos = Object.fromEntries(
    (content.data?.category_highlights || []).map((category) => [
      category.id,
      category.image || category.photos?.[0] || '',
    ]),
  );
  return (
    <>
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
      <header
        className="market-header pg-header"
        ref={header}
        onClick={(e) => {
          if (e.target.closest('a')) closeMenus();
        }}
      >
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
        <nav
          className="pg-r3 pg-home-cats"
          aria-label="Shop by category"
        >
          {categories.loading ? (
            <Loading text="Loading categories…" />
          ) : categories.error ? (
            <ErrorState error={categories.error} retry={categories.reload} />
          ) : (
            <HorizontalScroll
              label="categories"
              autoPlayInterval={2000}
              className="storefront-category-slider"
              trackClassName="storefront-category-track"
            >
              {menuItems.map((category, index) => {
                const photo = category.icon || categoryIcon(category.name) || known[category.id] || highlightPhotos[category.id];
                return (
                  <Link
                    className={`storefront-category pg-cat tone-${index % 4}`}
                    key={category.id}
                    href={category.href}
                    title={category.name}
                  >
                    <span className="pg-cat-pic">
                      {photo ? (
                        <img
                          src={photo}
                          alt=""
                          width="84"
                          height="84"
                          loading="lazy"
                          decoding="async"
                        />
                      ) : (
                        <CategoryArt name={category.name} />
                      )}
                    </span>
                    <strong>{category.name}</strong>
                  </Link>
                );
              })}
            </HorizontalScroll>
          )}
        </nav>
      </header>
    </>
  );
}
