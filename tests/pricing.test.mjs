import test from 'node:test';
import assert from 'node:assert/strict';
import { discountPercent } from '../lib/pricing.mjs';

test('discountPercent', () => {
  assert.equal(discountPercent(592, 1024), 42);
  assert.equal(discountPercent('571.00', '1024.00'), 44);
  assert.equal(discountPercent(500, 500), 0);
  assert.equal(discountPercent(600, 500), 0);
  assert.equal(discountPercent(500, null), 0);
});
