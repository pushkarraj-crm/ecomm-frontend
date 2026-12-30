import assert from 'node:assert/strict';
import test from 'node:test';
import { categoryMenuColumns, fitCount, homepageCategoryGroups, navbarCategories } from '../lib/category-menu.mjs';

test('homepage shortcuts target real branches and skip existing top-level categories', () => {
  const categories = [
    { id: 1, name: 'Accessories', children: [
      { id: 4, name: 'Mobiles & Accessories', slug: 'mobiles-accessories' },
      { id: 5, name: 'Computer Accessories' },
      { id: 6, name: 'Electronics & Accessories' },
    ] },
    { id: 2, name: 'Books' },
    { id: 3, name: 'Stationery & Office', children: [{ id: 7, name: 'Books' }] },
  ];
  const groups = homepageCategoryGroups(categories);
  assert.deepEqual(groups.map(({ name, href }) => [name, href]), [
    ['Mobiles & Tablets', '/category/mobiles-accessories/'],
    ['Computers & Electronics', '/shop/?category_ids=5,6'],
  ]);
  assert.equal(new Set(groups.map(({ symbol }) => symbol)).size, groups.length);
});

test('hide Sexual Health Capsules only in navigation at every level', () => {
  const hidden = { id: 9622, name: 'Sexual Health Capsules' };
  const group = { id: 1, name: 'Health', children: [hidden] };
  const nav = navbarCategories([hidden, group]);
  assert.equal(nav.length, 1);
  assert.deepEqual(nav[0].children, []);
  assert.deepEqual(group.children, [hidden]);
});

test('mega menu shows only the columns that fit, one per sub-category, no pages', () => {
  const groups = Array.from({ length: 21 }, (_, group) => ({
    id: group + 1,
    name: `Section ${group + 1}`,
    children: Array.from({ length: 19 }, (_, child) => ({
      id: `${group}-${child}`,
      name: `Category ${child}`,
    })),
  }));
  for (const [width, height] of [
    [1440, 540],
    [1024, 400],
    [768, 320],
    [390, 480],
    [320, 280],
  ]) {
    const menu = categoryMenuColumns(groups, width, height);
    assert.equal(menu.pages, undefined);
    assert.ok(menu.columns >= 1 && menu.columns <= 6);
    assert.equal(menu.sections.length, menu.columns);
    const names = menu.sections.map((section) => section.name);
    assert.equal(new Set(names).size, names.length, 'no duplicate headings');
    assert.deepEqual(names, groups.slice(0, menu.columns).map((g) => g.name));
    for (const section of menu.sections) {
      const rows = section.links.length + (section.more ? 1 : 0);
      assert.ok(176 + rows * 36 <= height || rows === 1);
      assert.equal(section.more, section.links.length < 19);
    }
  }
  const roomy = categoryMenuColumns(groups.slice(0, 2), 1440, 2000);
  assert.equal(roomy.sections.length, 2);
  assert.equal(roomy.sections[0].links.length, 19);
  assert.equal(roomy.sections[0].more, false);
});

test('leaf categories and empty category lists remain navigable', () => {
  const menu = categoryMenuColumns([{ id: 7, name: 'Accessories' }], 390, 480);
  assert.deepEqual(menu.sections[0].links, [{ id: 7, name: 'Shop all Accessories' }]);
  assert.equal(categoryMenuColumns([], 1440, 540).sections.length, 0);
});

test('fitCount keeps the leading items that fit beside the View all link', () => {
  assert.equal(fitCount([100, 100, 100], 1000, 80, 4), 3);
  assert.equal(fitCount([100, 100, 100], 300, 80, 4), 2);
  assert.equal(fitCount([100, 50, 100], 200, 80, 0), 1);
  assert.equal(fitCount([], 500, 80, 4), 0);
  assert.equal(fitCount([100], 50, 0, 0), 0);
  // header bar: 16 measured tab widths, 1000px bar, "View all" ~80px, 4px gap
  const tabs = [128, 124, 52, 51, 128, 135, 182, 131, 95, 129, 132, 205, 79, 63, 110, 155];
  assert.equal(fitCount(tabs, 1000, 80, 4), 7);
  assert.equal(fitCount(tabs, 5000, 80, 4), 16);
});

const LIVE_ROOTS = [
  'Women Fashion',
  'Women Western',
  'Men',
  'Kids',
  'Home & Kitchen',
  'Beauty & Health',
  'Jewellery & Accessories',
  'Bags & Footwear',
  'Electronics',
  'Sports & Fitness',
  'Car & Motorbike',
  'Office Supplies & Stationery',
  'Grocery',
  'Books',
  'Pet Supplies',
  'Musical Instruments',
];

test('live top-level categories all appear, in storefront order, with category page links', () => {
  // shuffled input, as the API may return it
  const roots = [...LIVE_ROOTS].reverse().map((name, index) => ({
    id: index + 100,
    name,
    slug: name.toLowerCase().replace(/[^a-z]+/g, '-'),
    children: [{ id: index + 200, name: 'Sub' }],
  }));
  const before = JSON.stringify(roots);
  const nav = navbarCategories(roots);
  assert.equal(nav.length, 16);
  assert.deepEqual(
    nav.map((group) => group.name),
    LIVE_ROOTS,
  );
  assert.equal(nav[0].href, '/category/women-fashion/');
  assert.equal(nav[0].children[0].name, 'Sub');
  assert.equal(JSON.stringify(roots), before);
});

test('categories without slugs or children still get a link and an empty child list', () => {
  const nav = navbarCategories([{ id: 901, name: 'Custom collection' }]);
  assert.equal(nav[0].id, 901);
  assert.equal(nav[0].href, '/shop/?category=901');
  assert.deepEqual(nav[0].children, []);
  assert.deepEqual(navbarCategories([]), []);
});

test('legacy Women Ethnic trees keep the Meesho order', () => {
  const nav = navbarCategories(
    ['Books', 'Women Western', 'Women Ethnic', 'Men'].map((name, id) => ({ id, name })),
  );
  assert.deepEqual(
    nav.map((group) => group.name),
    ['Women Ethnic', 'Women Western', 'Men', 'Books'],
  );
});
