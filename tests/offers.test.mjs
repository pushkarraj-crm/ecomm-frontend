import test from 'node:test';
import assert from 'node:assert/strict';
import { offerText } from '../lib/offers.mjs';

test('offerText', () => {
  assert.equal(offerText({ code: 'FIRST15', percent: 15, minimum_subtotal: '0.00' }), 'Extra 15% off with FIRST15');
  assert.equal(
    offerText({ code: 'BIG', percent: 10, minimum_subtotal: '499.00' }),
    'Extra 10% off with BIG on orders above ₹499',
  );
});
