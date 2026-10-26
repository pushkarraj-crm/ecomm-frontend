'use client';
import Link from 'next/link';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { categoryMenuColumns, fitCount, navbarCategories } from '@/lib/category-menu.mjs';

import { categoryPath, categoryUrl as categoryHref } from '@/lib/categories.mjs';
export default function CategoryNavbar({ categories = [] }) {
  const navigation = navbarCategories(categories);
  const categoryUrl = (id) =>
    categoryHref(categoryPath(categories, id).at(-1) || { id });
  const [active, setActive] = useState(null);
  // How many top-level tabs fit on one line before "View all", tied to the category list it was
  // measured for. Until that matches, every tab renders (clipped by overflow) so it can be measured.
  const [fit, setFit] = useState({ names: '', count: 0 });
  const bar = useRef(null),
    widths = useRef({ names: '', list: [] });
  const names = navigation.map((category) => category.name).join('|');
  useLayoutEffect(() => {
    const element = bar.current;
    if (!element || !navigation.length) return;
    function compute() {
      // hidden (phone) or not laid out yet: measure later, when the observer reports a size
      if (!element.clientWidth) return;
      if (widths.current.names !== names) {
        const tabs = [...element.querySelectorAll('[data-nav-tab]')];
        if (tabs.length !== navigation.length) return;
        widths.current = { names, list: tabs.map((tab) => tab.getBoundingClientRect().width) };
      }
      const gap = parseFloat(getComputedStyle(element).columnGap) || 0;
      const viewAll = element.querySelector('[data-nav-all]')?.getBoundingClientRect().width || 0;
      const count = fitCount(widths.current.list, element.clientWidth, viewAll, gap);
      setFit((current) =>
        current.names === names && current.count === count ? current : { names, count },
      );
    }
    compute();
    const observer = new ResizeObserver(compute);
    observer.observe(element);
    return () => observer.disconnect();
  }, [names, navigation.length]);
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
  const menu = categoryMenuColumns(groups, viewport.width, viewport.height);
  const shown = fit.names === names ? navigation.slice(0, fit.count) : navigation;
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
      <div className="market-mega-tabs pg-navfit" ref={bar}>
        {shown.map((category) => (
          <button
            key={category.id}
            data-nav-tab=""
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
        <Link href="/home/categories/" onPointerEnter={closeMenu} data-nav-all="">
          View all
        </Link>
      </div>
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
            {menu.sections.map((group) => (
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
                  {group.more && (
                    <Link href={categoryUrl(group.id)} className="is-more">
                      <span>More…</span>
                    </Link>
                  )}
                </div>
              </section>
            ))}
          </div>
          <div className="market-mega-footer">
            <Link className="market-mega-viewall" href={selected.href || categoryUrl(selected.id)}>
              View all {selected.name} <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>
      )}
    </nav>
  );
}
