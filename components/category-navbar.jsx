'use client';
import Link from 'next/link';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import HorizontalScroll from './horizontal-scroll';
import { categoryMenuPages, navbarCategories } from '@/lib/category-menu.mjs';

import { categoryPath, categoryUrl as categoryHref } from '@/lib/categories.mjs';
export default function CategoryNavbar({ categories = [] }) {
  const navigation = navbarCategories(categories);
  const categoryUrl = (id) =>
    categoryHref(categoryPath(categories, id).at(-1) || { id });
  const [active, setActive] = useState(null);
  const [page, setPage] = useState(0);
  const [viewport, setViewport] = useState({
    width: 1024,
    height: 420,
    overlay: false,
  });
  const nav = useRef(null),
    hoverTimer = useRef(null);
  const cancelHover = useCallback(() => {
    clearTimeout(hoverTimer.current);
    hoverTimer.current = null;
  }, []);
  const closeMenu = useCallback(() => {
    cancelHover();
    setActive(null);
  }, [cancelHover]);
  function openOnHover(event, id) {
    if (event.pointerType !== 'mouse' || !window.matchMedia('(hover: hover)').matches)
      return;
    cancelHover();
    const trigger = event.currentTarget;
    hoverTimer.current = setTimeout(() => {
      hoverTimer.current = null;
      if (trigger.matches(':hover')) setActive(String(id));
    }, 220);
  }
  useEffect(() => {
    function outside(event) {
      if (!nav.current?.contains(event.target)) closeMenu();
    }
    function pointerMoved(event) {
      if (event.pointerType === 'mouse') outside(event);
    }
    function escape(event) {
      if (event.key === 'Escape') {
        nav.current?.querySelector('[aria-expanded="true"]')?.focus();
        closeMenu();
      }
    }
    document.addEventListener('pointerdown', outside);
    document.addEventListener('pointermove', pointerMoved);
    document.addEventListener('keydown', escape);
    window.addEventListener('blur', closeMenu);
    return () => {
      cancelHover();
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('pointermove', pointerMoved);
      document.removeEventListener('keydown', escape);
      window.removeEventListener('blur', closeMenu);
    };
  }, [cancelHover, closeMenu]);
  useLayoutEffect(() => {
    if (!active) return;
    setPage(0);
    function measure() {
      const rect = nav.current.getBoundingClientRect();
      const visual = window.visualViewport;
      const screenHeight = visual?.height || window.innerHeight;
      const available = Math.floor(
        screenHeight + (visual?.offsetTop || 0) - rect.bottom - 12,
      );
      const overlay = available < 240;
      setViewport({
        width: overlay ? window.innerWidth - 16 : Math.min(rect.width, 1120),
        height: Math.min(420, overlay ? screenHeight - 16 : available),
        overlay,
      });
      setPage(0);
    }
    measure();
    window.addEventListener('resize', measure);
    window.visualViewport?.addEventListener('resize', measure);
    window.addEventListener('scroll', closeMenu, { passive: true });
    return () => {
      window.removeEventListener('resize', measure);
      window.visualViewport?.removeEventListener('resize', measure);
      window.removeEventListener('scroll', closeMenu);
    };
  }, [active, closeMenu]);
  const selected = navigation.find((category) => String(category.id) === active);
  const groups = selected?.children?.length
    ? selected.children
    : selected
      ? [selected]
      : [];
  const menu = categoryMenuPages(groups, viewport.width, viewport.height);
  const visiblePage = Math.min(page, Math.max(0, menu.pages.length - 1));
  return (
    <nav
      className="market-mega-nav"
      aria-label="Shopping categories"
      ref={nav}
      onPointerLeave={closeMenu}
      onClick={(event) => {
        if (event.target.closest('a')) closeMenu();
      }}
    >
      <HorizontalScroll label="navigation categories" trackClassName="market-mega-tabs">
        {navigation.map((category) => (
          <button
            key={category.id}
            type="button"
            title={category.name}
            className={active === String(category.id) ? 'is-active' : ''}
            aria-expanded={active === String(category.id)}
            aria-controls="market-category-panel"
            onPointerEnter={(event) => openOnHover(event, category.id)}
            onPointerLeave={cancelHover}
            onClick={() => {
              cancelHover();
              setActive((value) =>
                value === String(category.id) ? null : String(category.id),
              );
            }}
          >
            {category.name}
          </button>
        ))}
        <Link href="/home/categories/" onPointerEnter={closeMenu}>
          View all
        </Link>
      </HorizontalScroll>
      {selected && (
        <div
          id="market-category-panel"
          className={`market-mega-panel${viewport.overlay ? ' is-viewport-overlay' : ''}`}
          style={{ '--menu-columns': menu.columns, maxHeight: viewport.height }}
          aria-label={`${selected.name} categories`}
        >
          <div className="market-mega-panel-heading">
            <Link href={selected.href || categoryUrl(selected.id)}>
              Shop all {selected.name} <span aria-hidden="true">→</span>
            </Link>
            <button type="button" onClick={closeMenu} aria-label="Close categories">
              ×
            </button>
          </div>
          <div className="market-mega-columns">
            {(menu.pages[visiblePage] || []).map((group) => (
              <section className="market-mega-column" key={group.key}>
                <h2>
                  <Link href={categoryUrl(group.id)} title={group.name}>
                    {group.name}
                  </Link>
                </h2>
                <div className="market-mega-pills">
                  {group.links.map((child) => (
                    <Link
                      key={child.id}
                      href={categoryUrl(child.id)}
                      title={child.name}
                    >
                      <span>{child.name}</span>
                    </Link>
                  ))}
                </div>
              </section>
            ))}
          </div>
          {menu.pages.length > 1 && (
            <div className="market-mega-pagination" aria-label="Category pages">
              <button
                type="button"
                disabled={visiblePage === 0}
                onClick={() => setPage(visiblePage - 1)}
              >
                ← Previous
              </button>
              <span role="status" aria-live="polite">
                {visiblePage + 1} / {menu.pages.length}
              </span>
              <button
                type="button"
                disabled={visiblePage === menu.pages.length - 1}
                onClick={() => setPage(visiblePage + 1)}
              >
                Next →
              </button>
            </div>
          )}
        </div>
      )}
    </nav>
  );
}
