'use client';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useRef } from 'react';
import { SELLER_APP_URL, itemsOf } from '@/lib/api.mjs';
import { useResource, useStore } from './store-provider';
import MarketIcon from './market-icon';
import SearchSuggestions from './search-suggestions';
import ProfileMenu from './profile-menu';
import DeliveryCheck from './delivery-check';
import { categoryIcon, categoryPhotos, homeCategoryShortcuts } from '@/lib/categories.mjs';
import { homepageCategoryGroups, navbarCategories, visibleMenuItems } from '@/lib/category-menu.mjs';
import CategoryArt from './category-art';
import HorizontalScroll from './horizontal-scroll';
import { Loading, ErrorState } from './ui';
function CompactTabs({ items }) {
  const path = usePathname();
  const query = useSearchParams();
  const category = query.get('category');
  const ids = query.get('category_ids');
  const tabs = [
    { href: '/', name: 'For You' },
    ...items,
    { href: '/shop/?sort=newest', name: 'New arrivals' },
    { href: '/home/categories/', name: 'All categories' },
  ];
  const active = tabs.find(({ href }) => {
    const [route, search] = href.split('?');
    if (route !== path) return false;
    if (!search) return true;
    const params = new URLSearchParams(search);
    if (params.has('sort')) return params.get('sort') === query.get('sort') && !category && !ids;
    return (category && params.get('category') === category) ||
      (ids && params.get('category_ids') === ids);
  })?.href;
  const row = useRef(null);
  useEffect(() => {
    const nav = row.current;
    const tab = nav.querySelector('[aria-current]');
    nav.scrollLeft = tab ? tab.offsetLeft - (nav.clientWidth - tab.offsetWidth) / 2 : 0;
  }, [active, items.length]);
  return (
    <nav ref={row} className="pg-compact-tabs" aria-label="Shop by category">
      {tabs.map(({ href, name, symbol }) => {
        const tv = name === 'TVs & Large Appliances';
        const gaming = name === 'Gaming';
        return (
          <Link key={href} href={href} title={name} aria-current={href === active ? 'page' : undefined}>
            {(symbol || tv || gaming) && (
              <span className="pg-tab-symbol" aria-hidden="true">
                {symbol || (tv ? '📺' : '🎮')}
              </span>
            )}
            {name}
          </Link>
        );
      })}
    </nav>
  );
}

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
  const menuItems = [
    ...topCategories,
    ...homepageCategoryGroups(list),
    ...visibleMenuItems(homeCategoryShortcuts(catalog)),
  ].filter((item, index, items) => items.findIndex(({ href }) => href === item.href) === index);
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
          <span>🚚 Delivery included</span>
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
            <picture>
              <source media="(max-width: 599px)" srcSet="/brand/logo-mark.png" />
              <img src="/brand/logo.png" alt="Prigamart" width="192" height="40" />
            </picture>
          </Link>
          <SearchSuggestions categories={list} />
          <div className="pg-actions">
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
        <div className="pg-mobile-delivery">
          <DeliveryCheck key={session?.email || "guest"} compact currentLocation session={session?.email || null} />
        </div>
        <Suspense fallback={<div className="pg-compact-tabs" />}>
          <CompactTabs items={menuItems} />
        </Suspense>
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
                      {category.symbol ? (
                        <span className="pg-cat-symbol" aria-hidden="true">{category.symbol}</span>
                      ) : photo ? (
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
