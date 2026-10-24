import test from 'node:test';
import assert from 'node:assert/strict';
import { addGuestItem, mergeGuestCart, readGuestCart, removeGuestItem, setGuestQuantity } from '../lib/guest-cart.mjs';

const mem = () => {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
  };
};
const line = (id, quantity = 1, stock = 5) => ({ variant_id: id, product_id: 1, quantity, name: 'P', price: 10, stock });

test('addGuestItem sums quantity for the same variant and caps at stock', () => {
  const s = mem();
  addGuestItem(line(1, 2, 3), s);
  const items = addGuestItem(line(1, 2, 3), s);
  assert.equal(items.length, 1);
  assert.equal(items[0].quantity, 3);
});

test('corrupt JSON reads as empty', () => {
  const s = mem();
  s.setItem('marketplace_guest_cart', '{nope');
  assert.deepEqual(readGuestCart(s), []);
});

test('mergeGuestCart is idempotent', async () => {
  const s = mem();
  addGuestItem(line(1), s);
  addGuestItem(line(2), s);
  const posted = [];
  const post = async (b) => posted.push(b);
  const first = await mergeGuestCart(post, s);
  assert.equal(first.moved, 2);
  assert.deepEqual(posted[0], { variant_id: 1, quantity: 1 });
  assert.deepEqual(readGuestCart(s), []);
  await mergeGuestCart(post, s);
  assert.equal(posted.length, 2);
});

test('mergeGuestCart keeps failed lines', async () => {
  const s = mem();
  addGuestItem(line(1), s);
  addGuestItem(line(2), s);
  const r = await mergeGuestCart(async (b) => {
    if (b.variant_id === 2) throw new Error('network');
  }, s);
  assert.equal(r.moved, 1);
  assert.equal(r.failed.length, 1);
  assert.equal(r.failed[0].variant_id, 2);
  assert.equal(readGuestCart(s).length, 1);
});

test('mergeGuestCart drops 4xx lines and reports them', async () => {
  const s = mem();
  addGuestItem(line(1), s);
  const r = await mergeGuestCart(async () => {
    throw Object.assign(new Error('gone'), { status: 400 });
  }, s);
  assert.equal(r.dropped.length, 1);
  assert.equal(r.failed.length, 0);
  assert.deepEqual(readGuestCart(s), []);
});

test('zero or missing stock cannot be added', () => {
  const s = mem();
  assert.deepEqual(addGuestItem(line(1, 1, 0), s), []);
  const { stock, ...noStock } = line(2);
  assert.deepEqual(addGuestItem(noStock, s), []);
});

test('setGuestQuantity caps at stock; removeGuestItem removes', () => {
  const s = mem();
  addGuestItem(line(1, 1, 3), s);
  assert.equal(setGuestQuantity(1, 9, s)[0].quantity, 3);
  assert.deepEqual(removeGuestItem(1, s), []);
});

const httpErr = (status) => Object.assign(new Error('x'), { status });

test('401 stops the merge and keeps every line', async () => {
  const s = mem();
  [1, 2, 3].forEach((id) => addGuestItem(line(id), s));
  let calls = 0;
  const r = await mergeGuestCart(async () => {
    calls++;
    throw httpErr(401);
  }, s);
  assert.equal(calls, 1);
  assert.equal(r.failed.length, 3);
  assert.equal(readGuestCart(s).length, 3);
});

test('429 keeps the line', async () => {
  const s = mem();
  addGuestItem(line(1), s);
  const r = await mergeGuestCart(async () => {
    throw httpErr(429);
  }, s);
  assert.equal(r.dropped.length, 0);
  assert.equal(readGuestCart(s).length, 1);
});

test('guestAddProblem reports a no-op add (stock cap / out of stock)', async () => {
  const { guestAddProblem } = await import('../lib/guest-cart.mjs');
  const s = mem();
  const before = readGuestCart(s);
  const once = addGuestItem(line(1, 3, 3), s);
  assert.equal(guestAddProblem(before, once, 1, 3), null);
  const again = addGuestItem(line(1, 1, 3), s);
  assert.equal(guestAddProblem(once, again, 1, 3), 'Only 3 in stock — your cart already has the maximum.');
  const none = addGuestItem(line(2, 1, 0), s);
  assert.equal(guestAddProblem(again, none, 2, 0), 'This item is out of stock.');
});
