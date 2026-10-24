import test from 'node:test';
import assert from 'node:assert/strict';
import { pageTitles, productMeta, categoryMeta, DEFAULT_OG_IMAGE } from '../lib/seo.mjs';
import { rootPages, informationPages } from '../lib/site-pages.mjs';

test('every page has a clean title', () => {
  for (const slug of [...rootPages, ...informationPages]) {
    const p = pageTitles[slug];
    assert.ok(p?.title && p.description, slug);
    assert.doesNotMatch(p.title + p.description, /Bootstrap|Unimart/i, slug);
  }
});
test('productMeta', () => {
  const m = productMeta({ name: 'Saree', price: '592.00', images: [] }, 'https://x');
  assert.equal(m.title, 'Saree — ₹592');
  assert.equal(DEFAULT_OG_IMAGE, '/og-default.png');
  assert.ok(m.openGraph.images[0].url.endsWith('/og-default.png'));
  const n = productMeta({ name: 'Saree', price: 592, images: ['https://c/i.jpg'] }, 'https://x');
  assert.equal(n.openGraph.images[0].url, 'https://c/i.jpg');
  assert.equal(n.twitter.images[0], 'https://c/i.jpg');
});
test('categoryMeta', () => {
  const m = categoryMeta({ name: 'Kurtis', slug: 'kurtis' }, '', 'https://x');
  assert.equal(m.title, 'Kurtis');
  assert.ok(m.openGraph.images[0].url.endsWith('/og-default.png'));
});
test('productMeta title price: no ₹0, keeps paise, drops .00', () => {
  const t = (price) => productMeta({ name: 'Saree', price, images: [] }, 'https://x').title;
  assert.equal(t('592.50'), 'Saree — ₹592.50');
  assert.equal(t(592.5), 'Saree — ₹592.50');
  assert.equal(t('592.00'), 'Saree — ₹592');
  assert.equal(t(0), 'Saree');
  assert.equal(t('0.00'), 'Saree');
  assert.equal(t(null), 'Saree');
  assert.equal(t(undefined), 'Saree');
  assert.equal(t('abc'), 'Saree');
});
