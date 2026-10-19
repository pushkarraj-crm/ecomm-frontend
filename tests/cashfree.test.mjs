import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createCashfreeOrder,
  payCashfreeOrder,
  payWithCashfree,
} from '../lib/cashfree-payment.mjs';
globalThis.localStorage = { getItem: () => null, removeItem() {} };
const sample = {
  order_id: 42,
  total: 200,
  payment: {
    provider: 'cashfree',
    mode: 'sandbox',
    payment_session_id: 'session_test',
  },
};
test('embedded payments use the chosen secure field and confirm only after backend verification', async () => {
  const calls = [],
    saved = [];
  globalThis.sessionStorage = { setItem: (...args) => saved.push(args) };
  globalThis.fetch = async (url, init) => {
    calls.push({ url, body: JSON.parse(init.body) });
    return new Response(
      JSON.stringify(
        url.endsWith('/checkout/')
          ? sample
          : { order_id: 42, status: 'paid', mode: 'sandbox' },
      ),
    );
  };
  const component = { secure: true };
  const cashfree = {
    pay: async (options) => {
      assert.deepEqual(options, {
        paymentMethod: component,
        paymentSessionId: 'session_test',
      });
      return { paymentDetails: { paymentMessage: 'done' } };
    },
    checkout: () => assert.fail('Hosted checkout must never open'),
  };
  assert.equal(
    await payWithCashfree(
      { name: 'Buyer', coupon_code: 'SAVE10' },
      { cashfree, component },
    ),
    42,
  );
  assert.equal(calls.length, 2);
  assert.deepEqual(calls[1].body, { order_id: 42 });
  assert.deepEqual(saved, [['marketplace_verified_order', '42']]);
});
test('embedded SDK success cannot override a failed server verification', async () => {
  const saved = [];
  globalThis.sessionStorage = { setItem: (...args) => saved.push(args) };
  globalThis.fetch = async () =>
    new Response(JSON.stringify({ error: 'not paid' }), { status: 409 });
  await assert.rejects(
    payCashfreeOrder(sample, { pay: async () => ({ success: true }) }, {}),
    /not confirmed/,
  );
  assert.equal(saved.length, 0);
});
test('payment cannot create an order or open a hosted window without embedded fields', async () => {
  globalThis.fetch = () => assert.fail('Do not create an order without a payment form');
  await assert.rejects(payWithCashfree({}), /payment form/);
});
test('production mode cannot initialize this test payment flow', async () => {
  globalThis.fetch = async () =>
    new Response(
      JSON.stringify({ ...sample, payment: { ...sample.payment, mode: 'production' } }),
    );
  await assert.rejects(createCashfreeOrder({}), /incomplete/);
});
test('unconfigured Cashfree fails safely before payment processing', async () => {
  globalThis.fetch = async () =>
    new Response(JSON.stringify({ error: 'Cashfree sandbox is not configured yet.' }), {
      status: 503,
    });
  await assert.rejects(createCashfreeOrder({}), /temporarily unavailable/);
});
test('clean checkout URL resolves to the integrated checkout page', async () => {
  const { getTemplate } = await import('../lib/templates.mjs');
  assert.equal((await getTemplate('checkout')).kind, 'checkout');
});
test('previously paid order is verified without starting another payment', async () => {
  globalThis.sessionStorage = { setItem() {} };
  globalThis.fetch = async () =>
    new Response(JSON.stringify({ order_id: 42, status: 'paid', mode: 'sandbox' }));
  assert.equal(
    await payCashfreeOrder({ ...sample, order_status: 'paid' }, null, null),
    42,
  );
});
