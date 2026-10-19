import test from 'node:test';
import assert from 'node:assert/strict';
import { createCODOrder } from '../lib/cod-checkout.mjs';
const store = new Map();
globalThis.sessionStorage = {
  getItem: (key) => store.get(key) || null,
  setItem: (key, value) => store.set(key, String(value)),
  removeItem: (key) => store.delete(key),
};
test('COD retry reuses reference after a lost response without claiming paid status', async () => {
  store.clear();
  const calls = [];
  globalThis.fetch = async (url, options) => {
    calls.push({ url, body: JSON.parse(options.body) });
    throw new Error('Connection lost');
  };
  await assert.rejects(createCODOrder({ name: 'Buyer', address_id: 2 }));
  globalThis.fetch = async (url, options) => {
    calls.push({ url, body: JSON.parse(options.body) });
    return new Response(
      JSON.stringify({
        order_id: 21,
        payment_method: 'cod',
        payment_status: 'pending',
        order_status: 'pending',
      }),
    );
  };
  const result = await createCODOrder({ name: 'Buyer', address_id: 2 });
  assert.equal(result.order_id, 21);
  assert.equal(calls[0].body.idempotency_key, calls[1].body.idempotency_key);
  assert.ok(calls[1].url.endsWith('/orders/cod/checkout/'));
  assert.equal(store.get('marketplace_verified_order'), undefined);
  assert.equal(store.get('marketplace_confirmed_cod_order'), '21');
  assert.equal(store.has('marketplace_cod_attempt'), false);
});
test('unconfirmed COD response cannot become a placed-order confirmation', async () => {
  store.clear();
  globalThis.fetch = async () =>
    new Response(
      JSON.stringify({
        order_id: 21,
        payment_method: 'prepaid',
        payment_status: 'paid',
        order_status: 'paid',
      }),
    );
  await assert.rejects(createCODOrder({ address_id: 2 }), /incomplete/);
  assert.equal(store.has('marketplace_confirmed_cod_order'), false);
});
