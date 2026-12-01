import { lowestPrice, productImages } from './api.mjs';
import { discountPercent } from './pricing.mjs';

// Same price/MRP choice ProductCard uses.
export function isDiscounted(product) {
  const price = lowestPrice(product);
  const v = product.variants || [];
  const pv =
    v.find((x) => Number(x.price) === Number(price) && Number(x.stock) > 0) ||
    v.find((x) => Number(x.price) === Number(price));
  return discountPercent(price, Number(pv?.original_price)) > 0;
}

export const HERO_COLLAGE_ROTATE_MS = 150000;
export const HERO_COLLAGE_SIZE = 4;

// Page `page` of the collage pool, `size` at a time, wrapping around the end.
export function collagePage(pool, page, size = HERO_COLLAGE_SIZE) {
  const list = pool || [];
  if (list.length <= size) return list;
  const start = (((page * size) % list.length) + list.length) % list.length;
  return Array.from({ length: size }, (_, k) => list[(start + k) % list.length]);
}

// Up to `limit` products for the default hero collage: in stock with a photo,
// discounted first, then newest (by created_at, else the given order). Deterministic.
export function heroProducts(products, limit = 4) {
  const time = (p) => Date.parse(p.created_at) || 0;
  return (products || [])
    .map((product, index) => ({ product, index, image: productImages(product)[0] }))
    .filter(
      ({ product, image }) =>
        image && (product.variants || []).some((v) => Number(v.stock) > 0),
    )
    .sort(
      (a, b) =>
        isDiscounted(b.product) - isDiscounted(a.product) ||
        time(b.product) - time(a.product) ||
        a.index - b.index,
    )
    .slice(0, limit)
    .map(({ product, image }) => ({ product, image }));
}

// Home page product rows: "Just arrived" window and the rotating featured categories.
export const JUST_ARRIVED_HOURS = 48;
export const FEATURED_ROTATE_HOURS = 6;
const HOUR = 3600 * 1000;

// Products created within the last `hours` (inclusive); missing or bad created_at → excluded.
export function recentProducts(products, now, hours = JUST_ARRIVED_HOURS) {
  return (products || []).filter((product) => {
    const created = Date.parse(product?.created_at);
    return Number.isFinite(created) && now - created <= hours * HOUR && created <= now;
  });
}

export function rotationSlot(now, hours = FEATURED_ROTATE_HOURS) {
  return Math.floor(now / (hours * HOUR));
}

// Deterministic Fisher-Yates shuffle (mulberry32 PRNG) so every visitor sees the same order per slot.
export function seededOrder(items, seed) {
  const list = [...(items || [])];
  let state = (Number(seed) >>> 0) ^ 0x9e3779b9;
  const random = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

// Metadata comes from the existing store-content response: do not probe empty
// categories with separate product requests to discover whether a row can exist.
export function featuredCategoryCandidates(
  categories,
  highlights,
  now,
  minimum = 4,
  limit = 2,
) {
  const eligible = new Set(
    (highlights || [])
      .filter((row) => Number(row.products) >= minimum)
      .map((row) => String(row.id)),
  );
  return seededOrder(
    (categories || []).filter((category) => eligible.has(String(category.id))),
    rotationSlot(now),
  ).slice(0, limit);
}
