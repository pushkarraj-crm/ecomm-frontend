import test from 'node:test';
import assert from 'node:assert/strict';
import { returnText, heightText } from '../lib/product-info.mjs';

test('returnText', () => {
  assert.equal(returnText({ return_policy: 'return_and_exchange', return_days: 7 }), '7-day return or exchange');
  assert.equal(returnText({ return_policy: 'return_and_exchange', return_days: 2 }), '2-day return or exchange');
  assert.equal(returnText({ return_policy: 'return_and_exchange' }), 'Easy returns');
  assert.equal(returnText({ return_policy: 'no_return', return_days: null }), 'No returns');
  assert.equal(returnText({}), 'Easy returns');
  assert.equal(returnText({ return_policy: 'weird' }), 'Easy returns');
  assert.equal(returnText(null), 'Easy returns');
});

test('awayText shows the last IST day away', async () => {
  const { awayText } = await import('../lib/product-info.mjs');
  assert.equal(awayText(null), '');
  // 3 Nov 00:00 IST end means the seller is away through 2 Nov.
  assert.equal(awayText('2026-11-02T18:30:00Z'), 'Currently unavailable — seller is away until 2 Nov');
});


test('product height includes its selected unit and stays hidden if missing', () => {
  assert.equal(heightText({catalog_details: {height: '12.5', dimension_unit: 'ft'}}), '12.5 ft');
  assert.equal(heightText({catalog_details: {height: '20', dimension_unit: 'in'}}), '20 inch');
  assert.equal(heightText({catalog_details: {product_height: '5', product_dimension_unit: 'mm'}}), '5 mm');
  assert.equal(heightText({catalog_details: {height: '-1', dimension_unit: 'cm'}}), '');
  assert.equal(heightText({catalog_details: {height: '5'}}), '');
  assert.equal(heightText({}), '');
});
