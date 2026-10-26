'use client';
import { useEffect, useRef, useState } from 'react';
import CategoryFilter from './category-filter';
import { selectedCategoryIds } from '@/lib/categories.mjs';
import { itemsOf } from '@/lib/api.mjs';

export const COLOURS = {
  Red: '#e53935',
  Pink: '#ec6fa5',
  Blue: '#1e63d8',
  Green: '#2e9e5b',
  Yellow: '#f9c80e',
  Black: '#1b1d29',
  White: '#ffffff',
  Multicolour: 'conic-gradient(#e53935,#f9c80e,#2e9e5b,#1e63d8,#ec6fa5,#e53935)',
};
export const SIZES = ['Free Size', 'S', 'M', 'L', 'XL', 'XXL', 'UK 6', 'UK 7', 'UK 8', 'UK 9', 'UK 10'];
const PRICE_MAX = 2500;

// Bottom sheet with focus management: focus in on open, back to trigger on close,
// Esc / backdrop close, Tab kept inside, body scroll locked while open.
export function Sheet({ title, label = title, onClose, children, footer, className = '', lockScroll = true }) {
  const box = useRef(null);
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const opener = document.activeElement;
    const overflow = document.body.style.overflow;
    if (lockScroll) document.body.style.overflow = 'hidden';
    box.current?.focus();
    function key(e) {
      if (e.key === 'Escape') return close.current();
      if (e.key !== 'Tab') return;
      const f = [...box.current.querySelectorAll('button,input,select,a[href],summary,[tabindex="0"]')].filter(
        (el) => !el.disabled && el.offsetParent !== null,
      );
      if (!f.length) return e.preventDefault();
      const first = f[0],
        last = f.at(-1);
      if (e.shiftKey && (document.activeElement === first || document.activeElement === box.current)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
    document.addEventListener('keydown', key);
    return () => {
      document.removeEventListener('keydown', key);
      if (lockScroll) document.body.style.overflow = overflow;
      opener?.focus?.();
    };
  }, []);
  return (
    <>
      <div className="pg-scrim" onClick={onClose} aria-hidden="true" />
      <div className={`pg-sheet ${className}`} role="dialog" aria-modal="true" aria-label={label} tabIndex={-1} ref={box}>
        <div className="pg-sheet-head">
          <b>{title}</b>
          <button type="button" className="pg-sheet-x" aria-label={`Close ${title}`} onClick={onClose}>
            ✕
          </button>
        </div>
        <div className="pg-sheet-body">{children}</div>
        {footer && <div className="pg-sheet-foot">{footer}</div>}
      </div>
    </>
  );
}

function Group({ title, children }) {
  return (
    <details className="pg-fg" open>
      <summary>{title}</summary>
      <div className="pg-fgb">{children}</div>
    </details>
  );
}

function PriceFilter({ max, onMax }) {
  const cb = useRef(onMax);
  cb.current = onMax; // always the latest query, so a debounced commit can't overwrite newer changes
  const current = max ? Number(max) : PRICE_MAX;
  const [v, setV] = useState(current);
  useEffect(() => setV(current), [current]);
  const timer = useRef(null);
  const commit = (n) => cb.current(n >= PRICE_MAX ? '' : String(n));
  // Commit when the interaction ends too, so closing the sheet right after dragging keeps it.
  const flush = () => {
    if (timer.current == null) return;
    clearTimeout(timer.current);
    timer.current = null;
    commit(v);
  };
  useEffect(() => {
    if (v === current) return;
    timer.current = setTimeout(() => {
      timer.current = null;
      commit(v);
    }, 400);
    return () => {
      clearTimeout(timer.current);
      timer.current = null;
    };
  }, [v]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <>
      <div className="pg-prange">
        <span>₹0</span>
        <span>{v >= PRICE_MAX ? '₹2,500+' : '₹' + v.toLocaleString('en-IN')}</span>
      </div>
      <input
        type="range"
        min="0"
        max={PRICE_MAX}
        step="50"
        value={v}
        aria-label="Maximum price"
        onPointerUp={flush}
        onKeyUp={flush}
        onBlur={flush}
        onChange={(e) => setV(Number(e.target.value))}
      />
      <div className="pg-pchips">
        {[499, 999, 1499].map((n) => (
          <button
            key={n}
            type="button"
            aria-pressed={String(max) === String(n)}
            className={String(max) === String(n) ? 'on' : ''}
            onClick={() => onMax(String(max) === String(n) ? '' : String(n))}
          >
            Under ₹{n.toLocaleString('en-IN')}
          </button>
        ))}
      </div>
    </>
  );
}

export default function ListingFilters({ query, categories, onChange }) {
  function set(key, value) {
    const next = new URLSearchParams(query);
    if (value) next.set(key, value);
    else next.delete(key);
    next.delete('page');
    onChange(next);
  }
  function setCategories(ids) {
    const next = new URLSearchParams(query);
    next.delete('category');
    if (ids.length) next.set('category_ids', ids.join(','));
    else next.delete('category_ids');
    next.delete('page');
    onChange(next);
  }
  const toggle = (key, value) => set(key, query.get(key) === value ? '' : value);
  return (
    <div className="pg-filters-body">
      <CategoryFilter
        categories={itemsOf(categories.data)}
        selected={selectedCategoryIds(query)}
        onChange={setCategories}
        loading={categories.loading}
        error={categories.error}
        retry={categories.reload}
      />
      <Group title="Price">
        <PriceFilter max={query.get('max_price') || ''} onMax={(v) => {
          const next = new URLSearchParams(query);
          next.delete('min_price');
          if (v) next.set('max_price', v);
          else next.delete('max_price');
          next.delete('page');
          onChange(next);
        }} />
      </Group>
      <Group title="Customer rating">
        <div className="pg-pchips">
          {['4', '3'].map((r) => (
            <button
              key={r}
              type="button"
              aria-pressed={query.get('min_rating') === r}
              className={query.get('min_rating') === r ? 'on' : ''}
              onClick={() => toggle('min_rating', r)}
            >
              {r}★ & above
            </button>
          ))}
        </div>
      </Group>
      <Group title="Colour">
        <div className="pg-swatches">
          {Object.entries(COLOURS).map(([name, bg]) => (
            <button
              key={name}
              type="button"
              title={name}
              aria-label={name}
              aria-pressed={query.get('color') === name}
              className={'pg-swatch' + (query.get('color') === name ? ' on' : '')}
              style={{ background: bg }}
              onClick={() => toggle('color', name)}
            />
          ))}
        </div>
      </Group>
      <Group title="Size">
        <div className="pg-pchips">
          {SIZES.map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={query.get('size') === s}
              className={query.get('size') === s ? 'on' : ''}
              onClick={() => toggle('size', s)}
            >
              {s}
            </button>
          ))}
        </div>
      </Group>
      <Group title="Availability">
        <label className="pg-check">
          <input
            type="checkbox"
            checked={query.get('in_stock') === 'true'}
            onChange={(e) => set('in_stock', e.target.checked ? 'true' : '')}
          />
          <span aria-hidden="true" />
          In stock only
        </label>
      </Group>
    </div>
  );
}
