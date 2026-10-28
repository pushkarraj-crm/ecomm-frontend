// Batched, anonymous storefront counters for seller analytics.
// views = a product card was at least half visible (once per page), clicks = product page opened.
// Only product ids are sent; the server keeps per-product daily totals.
import { API_BASE } from './api.mjs';

export const STATS_BATCH = 50; // the server ignores ids past 50 per list

export function createStatsQueue(send, max = STATS_BATCH) {
  let views = new Set(),
    clicks = new Set(),
    seen = new Set(),
    page = null;
  function flush() {
    if (!views.size && !clicks.size) return;
    const body = JSON.stringify({ views: [...views], clicks: [...clicks] });
    views = new Set();
    clicks = new Set();
    send(body);
  }
  return {
    view(id, currentPage) {
      if (currentPage !== page) {
        page = currentPage;
        seen = new Set();
      }
      if (id == null || seen.has(id)) return;
      seen.add(id);
      views.add(id);
      if (views.size >= max) flush();
    },
    click(id) {
      if (id == null) return;
      clicks.add(id);
      if (clicks.size >= max) flush();
    },
    flush,
  };
}

function beacon(body) {
  const url = `${API_BASE}/products/stats/`;
  try {
    // A string body goes as text/plain, which needs no CORS preflight.
    if (!navigator.sendBeacon?.(url, body))
      fetch(url, { method: 'POST', body, keepalive: true, mode: 'no-cors' }).catch(() => {});
  } catch {}
}

let queue = null;
function shared() {
  if (!queue) {
    queue = createStatsQueue(beacon);
    addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && queue.flush());
    addEventListener('pagehide', () => queue.flush());
    // Long visits still report; hidden tabs already flushed and have nothing new.
    setInterval(() => document.visibilityState === 'visible' && queue.flush(), 30000);
  }
  return queue;
}

const pageKey = () => location.pathname + location.search;

export function trackClick(id) {
  if (API_BASE && typeof window !== 'undefined') shared().click(id);
}

// Counts a card once it is at least half visible; returns a cleanup for useEffect.
export function observeView(element, id) {
  if (!API_BASE || !element || typeof IntersectionObserver === 'undefined') return undefined;
  const observer = new IntersectionObserver(
    (entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        shared().view(id, pageKey());
        observer.disconnect();
      }
    },
    { threshold: 0.5 },
  );
  observer.observe(element);
  return () => observer.disconnect();
}
