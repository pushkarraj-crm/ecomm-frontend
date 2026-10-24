import test from 'node:test';
import assert from 'node:assert/strict';
import { nextPageNumber, mergeProducts, excludeProducts } from '../lib/feed.mjs';

test('nextPageNumber', () => {
  assert.equal(nextPageNumber({ next: 'https://api.x/api/products/?page=3&page_size=24' }), 3);
  assert.equal(nextPageNumber({ next: null, results: [] }), null);
  assert.equal(nextPageNumber([]), null); // unpaginated list
});
test('mergeProducts skips duplicates', () => {
  assert.deepEqual(mergeProducts([{ id: 1 }, { id: 2 }], [{ id: 2 }, { id: 3 }]).map((p) => p.id), [1, 2, 3]);
});
test('excludeProducts drops listed ids and tolerates no list', () => {
  const items = [{ id: 1 }, { id: 2 }, { id: 3 }];
  assert.deepEqual(excludeProducts(items, [1, '3']), [{ id: 2 }]);
  assert.equal(excludeProducts(items, null), items);
});
