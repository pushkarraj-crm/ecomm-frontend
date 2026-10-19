import test from 'node:test';
import assert from 'node:assert/strict';
import { payWithCashfree } from '../lib/cashfree-payment.mjs';
globalThis.localStorage = { getItem: () => null, removeItem() {} };
test('Cashfree sandbox checkout confirms only after backend verification', async () => {
  const calls = [],
    saved = [];
  globalThis.sessionStorage = { setItem: (...args) => saved.push(args) };
  globalThis.window = {
    Cashfree: (options) => {
      assert.equal(options.mode, 'sandbox');
      return {
        checkout: async (params) => {
          assert.deepEqual(params, {
            paymentSessionId: 'session_test',
            redirectTarget: '_modal',
          });
          return { paymentDetails: { paymentMessage: 'done' } };
        },
      };
    },
  };
  globalThis.fetch = async (url, init) => {
    calls.push({ url, body: JSON.parse(init.body) });
    return new Response(
      JSON.stringify(
        url.endsWith('/checkout/')
          ? {
              order_id: 42,
              payment: {
                provider: 'cashfree',
                mode: 'sandbox',
                payment_session_id: 'session_test',
              },
            }
          : { order_id: 42, status: 'paid', mode: 'sandbox' },
      ),
    );
  };
  assert.equal(await payWithCashfree({ name: 'Buyer' }), 42);
  assert.equal(calls.length, 2);
  assert.deepEqual(calls[1].body, { order_id: 42 });
  assert.deepEqual(saved, [['marketplace_verified_order', '42']]);
});
test('Cashfree modal result cannot override a failed server verification', async () => {
  const saved = [];
  globalThis.sessionStorage = { setItem: (...args) => saved.push(args) };
  globalThis.window = {
    Cashfree: () => ({
      checkout: async () => ({ paymentDetails: { paymentMessage: 'success' } }),
    }),
  };
  globalThis.fetch = async (url) =>
    url.endsWith('/checkout/')
      ? new Response(
          JSON.stringify({
            order_id: 43,
            payment: {
              provider: 'cashfree',
              mode: 'sandbox',
              payment_session_id: 'test',
            },
          }),
        )
      : new Response(JSON.stringify({ error: 'not paid' }), { status: 409 });
  await assert.rejects(payWithCashfree({}), /not confirmed/);
  assert.equal(saved.length, 0);
});
test('Cashfree production mode and incomplete sessions cannot open test checkout', async () => {
  let opened = false;
  globalThis.window = {
    Cashfree: () => {
      opened = true;
    },
  };
  globalThis.fetch = async () =>
    new Response(
      JSON.stringify({
        order_id: 44,
        payment: {
          provider: 'cashfree',
          mode: 'production',
          payment_session_id: 'test',
        },
      }),
    );
  await assert.rejects(payWithCashfree({}), /incomplete/);
  assert.equal(opened, false);
});
test('unconfigured Cashfree fails safely without opening SDK', async () => {
  let opened = false;
  globalThis.window = {
    Cashfree: () => {
      opened = true;
    },
  };
  globalThis.fetch = async () =>
    new Response(JSON.stringify({ error: 'Cashfree sandbox is not configured yet.' }), {
      status: 503,
    });
  await assert.rejects(payWithCashfree({}), /temporarily unavailable/);
  assert.equal(opened, false);
});

test('clean checkout URL resolves to the integrated checkout page', async () => {
  const { getTemplate } = await import('../lib/templates.mjs');
  const page = await getTemplate('checkout');
  assert.equal(page.kind, 'checkout');
});
