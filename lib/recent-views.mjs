import { productImages } from './api.mjs';

const key = 'prigamart.recent';

export function recentViews() {
  try {
    return JSON.parse(sessionStorage.getItem(key) || '[]')
      .filter((p) => p && /^[1-9]\d*$/.test(p.id) && typeof p.name === 'string' && typeof p.image === 'string')
      .slice(0, 8);
  } catch {
    return [];
  }
}

export function rememberView(product) {
  try {
    const { id, name, slug } = product;
    const image = productImages(product)[0];
    if (!image) return;
    const other = recentViews().filter((p) => String(p.id) !== String(id));
    sessionStorage.setItem(key, JSON.stringify([{ id, slug, name, image }, ...other.slice(0, 7)]));
  } catch {
    // Browsing still works if session storage is disabled.
  }
}

export function clearViews() {
  try { sessionStorage.removeItem(key); } catch {}
}
