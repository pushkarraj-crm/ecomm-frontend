import test from 'node:test';
import assert from 'node:assert/strict';
import { returnText } from '../lib/product-info.mjs';

test('returnText', () => {
  assert.equal(returnText({ return_policy: 'return_and_exchange', return_days: 7 }), '7-day return or exchange');
  assert.equal(returnText({ return_policy: 'return_and_exchange', return_days: 2 }), '2-day return or exchange');
  assert.equal(returnText({ return_policy: 'return_and_exchange' }), 'Easy returns');
  assert.equal(returnText({ return_policy: 'no_return', return_days: null }), 'No returns');
  assert.equal(returnText({}), 'Easy returns');
  assert.equal(returnText({ return_policy: 'weird' }), 'Easy returns');
  assert.equal(returnText(null), 'Easy returns');
});
