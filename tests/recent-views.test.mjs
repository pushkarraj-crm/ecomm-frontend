import test from 'node:test';
import assert from 'node:assert/strict';
import { recentViews, rememberView, clearViews } from '../lib/recent-views.mjs';

test('recent views are unique, newest first, bounded and clearable', (t) => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'sessionStorage');
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'sessionStorage', original);
    else delete globalThis.sessionStorage;
  });
  const storage = new Map();
  Object.defineProperty(globalThis, 'sessionStorage', { configurable: true, value: {
    getItem: (key) => storage.get(key),
    setItem: (key, value) => storage.set(key, value),
    removeItem: (key) => storage.delete(key),
  } });
  for (const id of [1,2,3,4,5,6,7,8,9,4]) {
    rememberView({ id, name: 'Demo', image: 'https://example.com/image.jpg' });
  }
  assert.deepEqual(recentViews().map((p) => p.id), [4,9,8,7,6,5,3,2]);
  clearViews();
  assert.deepEqual(recentViews(), []);
  storage.set('prigamart.recent', 'invalid');
  assert.deepEqual(recentViews(), []);
});
