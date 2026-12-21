import test from 'node:test';
import assert from 'node:assert/strict';
import { appliedFilters, removeFilter, SORTS } from '../lib/listing-query.mjs';

const names = (id) => ({ 7: 'Cotton Sarees', 9: 'Footwear' })[id];
test('appliedFilters labels', () => {
  const q = new URLSearchParams('category_ids=7,9&max_price=999&min_rating=4&color=Red&in_stock=true&sort=price_asc');
  assert.deepEqual(appliedFilters(q, names).map((f) => f.label),
    ['Cotton Sarees', 'Footwear', 'Under ₹999', '4★ & above', 'Red', 'In stock']);
});
test('unresolved categories keep their filter IDs without showing them to shoppers', () => {
  const query = new URLSearchParams('category_ids=7,10472');
  assert.deepEqual(appliedFilters(query, names).map(({ value, label }) => [value, label]), [
    ['7', 'Cotton Sarees'],
    ['10472', 'Selected category'],
  ]);
});
test('price labels', () => {
  const label = (s) => appliedFilters(new URLSearchParams(s), names)[0].label;
  assert.equal(label('min_price=500'), '₹500 and above');
  assert.equal(label('min_price=500&max_price=900'), '₹500 – ₹900');
});
test('removeFilter removes one category only', () => {
  const q = removeFilter(new URLSearchParams('category_ids=7,9&page=3'), 'category_ids', '7');
  assert.equal(q.get('category_ids'), '9');
  assert.equal(q.has('page'), false);
});
test('removeFilter drops empty category list', () => {
  assert.equal(removeFilter(new URLSearchParams('category_ids=7'), 'category_ids', '7').has('category_ids'), false);
});
test('removeFilter price removes the pair', () => {
  const q = removeFilter(new URLSearchParams('min_price=5&max_price=9&size=M'), 'price', '');
  assert.equal(q.has('min_price') || q.has('max_price'), false);
  assert.equal(q.get('size'), 'M');
});
test('SORTS default first is relevance (no sort param)', () => assert.equal(SORTS[0].value, ''));
