import test from 'node:test';
import assert from 'node:assert/strict';
import { homepageSlides, defaultHero } from '../lib/home-banner.mjs';
test('homepage slides preserve server order, cap results, and fall back safely', () => {
  assert.deepEqual(homepageSlides(null), [defaultHero]);
  assert.deepEqual(homepageSlides({ hero_slides: [{ title: 'Missing image' }] }), [
    defaultHero,
  ]);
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
    ['default', 'ad-7'],
  );
});
