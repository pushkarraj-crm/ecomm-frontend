import test from 'node:test';
import assert from 'node:assert/strict';
import { publicResource } from '../lib/public-resource.mjs';

test('simultaneous public consumers share one request, while later calls refresh data', async () => {
  const original = globalThis.fetch;
  let calls = 0,
    release;
  globalThis.fetch = () => {
    calls++;
    return new Promise((resolve) => {
      release = () => resolve(new Response(JSON.stringify({ value: calls })));
    });
  };
  try {
    const a = publicResource('/products/categories/');
    const b = publicResource('/products/categories/');
    assert.equal(calls, 1);
    assert.equal(a, b);
    release();
    assert.deepEqual(await a, { value: 1 });
    assert.deepEqual(await b, { value: 1 });
    const refreshed = publicResource('/products/categories/');
    assert.equal(calls, 2);
    release();
    assert.deepEqual(await refreshed, { value: 2 });
  } finally {
    globalThis.fetch = original;
  }
});

test('failed shared requests are cleared and different URLs stay independent', async () => {
  const original = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = async () => {
    calls++;
    return new Response('unavailable', { status: 503 });
  };
  try {
    await assert.rejects(publicResource('/products/store-content/'));
    globalThis.fetch = async () => {
      calls++;
      return new Response('[]');
    };
    await Promise.all([
      publicResource('/products/store-content/'),
      publicResource('/products/?page=1'),
    ]);
    assert.equal(calls, 3);
  } finally {
    globalThis.fetch = original;
  }
});
