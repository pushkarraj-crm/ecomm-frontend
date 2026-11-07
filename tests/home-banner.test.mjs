import test from 'node:test';
import assert from 'node:assert/strict';
import { homepageSlides, defaultBanners, categoryCard } from '../lib/home-banner.mjs';
test('homepage slides preserve server order, cap results, and fall back safely', () => {
  assert.deepEqual(homepageSlides(null), defaultBanners);
  assert.deepEqual(
    homepageSlides({ hero_slides: [{ title: 'Missing image' }] }),
    defaultBanners,
  );
  const slides = Array.from({ length: 15 }, (_, id) => ({
    id,
    title: `Slide ${id}`,
    image: '/images/banner.webp',
    button_link: '/shop/?category=2',
  }));
  const result = homepageSlides({ hero_slides: slides });
  assert.equal(result.length, 12);
  assert.equal(result[1].id, 1);
  assert.equal(result[0].button_text, 'Shop now');
  assert.equal(result[0].button_link, '/shop/?category=2');
});
test('banner buttons cannot navigate to external or script URLs', () => {
  for (const button_link of [
    'https://evil.test',
    '//evil.test',
    'javascript:alert(1)',
    '/%2fevil.test',
    '/\\evil.test',
    '/shop/%0a',
  ]) {
    const [slide] = homepageSlides({
      hero_slides: [{ title: 'Safe', image: '/image.webp', button_link }],
    });
    assert.equal(slide.button_link, '/shop/', button_link);
  }
});
test('sponsored seller ads follow the owner slides and are always labelled', () => {
  const owner = { id: 1, title: 'Owner', image: '/a.webp', button_link: '/shop/' };
  const ad = {
    id: 'ad-7',
    ad_id: 7,
    title: 'Ad',
    image: 'https://x.test/a.jpg',
    button_link: '//evil.test',
  };
  const result = homepageSlides({
    hero_slides: [owner],
    sponsored_slides: [ad, { ...ad, ad_id: 'x' }],
  });
  assert.deepEqual(
    result.map((s) => s.id),
    [1, 'ad-7'],
  );
  assert.equal(result[1].sponsored, true);
  assert.equal(result[1].button_link, '/shop/');
  const fallback = homepageSlides({ sponsored_slides: [ad] });
  assert.deepEqual(
    fallback.map((s) => s.id),
    [...defaultBanners.map((s) => s.id), 'ad-7'],
  );
});

const cat = (id, extra = {}) => ({
  id,
  name: `Cat ${id}`,
  slug: `cat-${id}`,
  from_price: '299.00',
  products: 12,
  tag: 'Up to 40% off',
  details: 'Kurtis, Sarees',
  image: null,
  photos: ['https://cdn.test/a.jpg', 'https://cdn.test/b.jpg'],
  ...extra,
});

test('category cards show From price, count and link to the category', () => {
  const card = categoryCard(cat(3, { from_price: '1299.00' }));
  assert.equal(card.price, '₹1,299');
  assert.equal(card.title, 'Cat 3');
  assert.equal(card.eyebrow, 'Up to 40% off');
  assert.equal(card.subtitle, '12 products · Kurtis, Sarees');
  assert.equal(card.button_link, '/category/cat-3/');
  assert.equal(card.image, 'https://cdn.test/a.jpg');
  assert.equal(categoryCard(cat(4, { slug: '../evil' })), null);
  assert.equal(categoryCard(cat(5, { from_price: '0' })), null);
  assert.deepEqual(categoryCard(cat(6, { photos: ['javascript:x'] })).photos, []);
});

test('categories replace the defaults and sponsored ads join after every two', () => {
  const ad = (n) => ({ id: `ad-${n}`, ad_id: n, title: 'Ad', image: '/a.jpg' });
  const result = homepageSlides({
    category_highlights: [cat(1), cat(2), cat(3)],
    sponsored_slides: [ad(7), ad(8)],
  });
  assert.deepEqual(
    result.map((s) => s.id),
    ['cat-1', 'cat-2', 'ad-7', 'cat-3', 'ad-8'],
  );
  const owner = { id: 9, title: 'Owner', image: '/o.jpg' };
  assert.equal(
    homepageSlides({ hero_slides: [owner], category_highlights: [cat(1)] })[0].id,
    9,
  );
});
