import test from 'node:test';
import assert from 'node:assert/strict';
import { categoryUrl, categoryBySlug, catalogLocation } from '../lib/categories.mjs';
const tree = [
  {
    id: 1,
    name: 'Women Ethnic',
    slug: 'women-ethnic',
    children: [
      {
        id: 2,
        name: 'Sarees',
        slug: 'sarees',
        children: [{ id: 3, name: 'All Sarees', slug: 'all-sarees' }],
      },
    ],
  },
];
test('category links use stored slugs and legacy IDs canonicalize without losing filters', () => {
  assert.equal(categoryUrl(tree[0]), '/category/women-ethnic/');
  assert.equal(categoryBySlug(tree, 'all-sarees').id, 3);
  assert.equal(categoryBySlug(tree, 'missing'), null);
  assert.equal(
    catalogLocation(
      tree,
      new URLSearchParams('category=3&page=1&sort=price_asc&min_price=100'),
    ),
    '/category/all-sarees/?sort=price_asc&min_price=100',
  );
  assert.equal(
    catalogLocation(tree, new URLSearchParams('category_ids=2&page=2')),
    '/category/sarees/?page=2',
  );
  assert.equal(
    catalogLocation(tree, new URLSearchParams('category_ids=1,2')),
    '/shop/?category_ids=1%2C2',
  );
  assert.equal(catalogLocation(tree, new URLSearchParams()), '/shop/');
  assert.equal(
    catalogLocation(tree, new URLSearchParams('category=999')),
    '/shop/?category=999',
  );
});
