import test from 'node:test';
import assert from 'node:assert/strict';
import { JUST_ARRIVED_HOURS, recentProducts, rotationSlot, seededOrder } from '../lib/home-rows.mjs';

const now = Date.parse('2026-10-25T12:00:00Z');
const ago = (hours) => new Date(now - hours * 3600 * 1000).toISOString();

test('just arrived keeps products inside the 48h window, boundary included', () => {
  assert.equal(JUST_ARRIVED_HOURS, 48);
  const products = [
    { id: 1, created_at: ago(1) },
    { id: 2, created_at: ago(48) },
    { id: 3, created_at: new Date(now - 48 * 3600 * 1000 - 1).toISOString() },
    { id: 4 },
    { id: 5, created_at: 'not a date' },
    { id: 6, created_at: ago(-1) },
  ];
  assert.deepEqual(
    recentProducts(products, now).map((p) => p.id),
    [1, 2],
  );
  assert.deepEqual(recentProducts(undefined, now), []);
});

test('rotation slot changes every 6 hours', () => {
  const window = 6 * 3600 * 1000;
  const start = rotationSlot(now) * window;
  assert.equal(rotationSlot(start), rotationSlot(start + window - 1));
  assert.equal(rotationSlot(start + window), rotationSlot(start) + 1);
});

test('seeded order: same slot same order, other slot different order, empty pool empty', () => {
  const pool = ['Sarees', 'Kurtis', 'Mobiles', 'Watches', 'Shoes', 'Bags'];
  const slot = rotationSlot(now);
  assert.deepEqual(seededOrder(pool, slot), seededOrder(pool, slot));
  assert.notDeepEqual(seededOrder(pool, slot), seededOrder(pool, slot + 1));
  assert.deepEqual([...seededOrder(pool, slot)].sort(), [...pool].sort());
  assert.deepEqual(seededOrder([], slot), []);
  assert.deepEqual(pool, ['Sarees', 'Kurtis', 'Mobiles', 'Watches', 'Shoes', 'Bags']);
});

test('heroProducts picks in-stock products with photos, discounted first, then newest', async () => {
  const { heroProducts } = await import('../lib/home-rows.mjs');
  const p = (id, { stock = 3, img = true, mrp = null, created = ago(id) } = {}) => ({
    id,
    name: `P${id}`,
    created_at: created,
    variants: [{ price: 100, original_price: mrp, stock, images: img ? [`https://cdn.example/${id}.jpg`] : [] }],
  });
  const list = [p(1), p(2, { mrp: 150 }), p(3, { stock: 0, mrp: 200 }), p(4, { img: false }), p(5), p(6, { mrp: 120 }), p(7)];
  const picked = heroProducts(list);
  assert.deepEqual(picked.map((x) => x.product.id), [2, 6, 1, 5]);
  assert.equal(picked[0].image, 'https://cdn.example/2.jpg');
  assert.deepEqual(heroProducts(list), picked);
  assert.deepEqual(heroProducts([]), []);
  assert.deepEqual(heroProducts([p(4, { img: false })]), []);
});

test('collagePage shows 4 at a time and wraps around the pool', async () => {
  const { collagePage, HERO_COLLAGE_ROTATE_MS } = await import('../lib/home-rows.mjs');
  assert.equal(HERO_COLLAGE_ROTATE_MS, 150000);
  const pool = [1, 2, 3, 4, 5, 6];
  assert.deepEqual(collagePage(pool, 0), [1, 2, 3, 4]);
  assert.deepEqual(collagePage(pool, 1), [5, 6, 1, 2]);
  assert.deepEqual(collagePage(pool, 2), [3, 4, 5, 6]);
  assert.deepEqual(collagePage(pool, 3), [1, 2, 3, 4]);
  assert.deepEqual(collagePage([1, 2, 3], 5), [1, 2, 3]);
  assert.deepEqual(collagePage([], 1), []);
});
