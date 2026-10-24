import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PAYU_ACTIONS,
  checkedPayUFields,
  createPayUOrder,
  verifyPayUOrder,
} from '../lib/payu-payment.mjs';
const sample = {
  order_id: 12,
  payment: {
    provider: 'payu',
    mode: 'test',
    action: 'https://test.payu.in/_payment',
    fields: Object.fromEntries(
      [
        'key',
        'txnid',
        'amount',
        'productinfo',
        'firstname',
        'email',
        'phone',
        'surl',
        'furl',
        'hash',
      ].map((key) => [key, 'test-value']),
    ),
  },
};
test('custom payment form only accepts PayU test endpoint and approved fields', () => {
  const fields = checkedPayUFields({
    ...sample,
    payment: {
      ...sample.payment,
      fields: { ...sample.payment.fields, salt: 'must-not-be-forwarded' },
    },
  });
  assert.equal(fields.salt, undefined);
  assert.throws(
    () =>
      checkedPayUFields({
        ...sample,
        payment: { ...sample.payment, action: 'https://attacker.test' },
      }),
    /Unsupported/,
  );
  assert.throws(
    () =>
      checkedPayUFields({ ...sample, payment: { ...sample.payment, mode: 'live' } }),
    /Unsupported/,
  );
  assert.throws(
    () =>
      checkedPayUFields({ ...sample, payment: { ...sample.payment, mode: 'x' } }),
    /Unsupported/,
  );
});
const live = {
  ...sample,
  payment: { ...sample.payment, mode: 'live', action: PAYU_ACTIONS.live },
};
test('live mode accepted only with the live URL; output has exactly ten fields', async () => {
  const fields = checkedPayUFields({
    ...live,
    payment: { ...live.payment, fields: { ...live.payment.fields, pg: 'CC' } },
  });
  assert.deepEqual(Object.keys(fields).sort(), Object.keys(sample.payment.fields).sort());
  assert.equal(Object.keys(fields).length, 10);
  globalThis.fetch = async () => new Response(JSON.stringify(live));
  assert.equal((await createPayUOrder({})).order_id, 12);
  globalThis.fetch = async () =>
    new Response(JSON.stringify({ status: 'paid', order_id: 12, mode: 'live' }));
  globalThis.sessionStorage = { setItem() {} };
  assert.equal(await verifyPayUOrder(12), 12);
});
test('payment verification requires paid status and matching order before confirmation', async () => {
  const saved = [];
  globalThis.sessionStorage = { setItem: (...args) => saved.push(args) };
  globalThis.fetch = async () =>
    new Response(JSON.stringify({ status: 'paid', order_id: 99, mode: 'test' }));
  await assert.rejects(verifyPayUOrder(12), /not been verified/);
  assert.equal(saved.length, 0);
  globalThis.fetch = async () =>
    new Response(JSON.stringify({ status: 'paid', order_id: 12, mode: 'test' }));
  assert.equal(await verifyPayUOrder(12), 12);
  assert.deepEqual(saved, [['marketplace_verified_order', '12']]);
});
test('checkout starts using the PayU API and rejects incomplete responses', async () => {
  const calls = [];
  globalThis.fetch = async (url, options) => {
    calls.push({ url, body: JSON.parse(options.body) });
    return new Response(JSON.stringify(sample));
  };
  assert.equal((await createPayUOrder({ address_id: 1 })).order_id, 12);
  assert.ok(calls[0].url.endsWith('/orders/payu/checkout/'));
  assert.deepEqual(calls[0].body, { address_id: 1 });
  globalThis.fetch = async () =>
    new Response(JSON.stringify({ order_id: 12, payment: {} }));
  await assert.rejects(createPayUOrder({ address_id: 1 }), /incomplete/);
});
