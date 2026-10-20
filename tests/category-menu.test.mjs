import assert from 'node:assert/strict';
import test from 'node:test';
import { categoryMenuPages, navbarCategories } from '../lib/category-menu.mjs';

test('category pages fit desktop and mobile capacity without losing nested links', () => {
  const groups = Array.from({ length: 21 }, (_, group) => ({
    id: group + 1,
    name: `Section ${group + 1}`,
    children: Array.from({ length: 19 }, (_, child) => ({
      id: `${group}-${child}`,
      name: `Category ${child}`,
    })),
  }));
  const expected = groups.flatMap((group) => group.children.map((child) => child.id));
  for (const [width, height] of [
    [1440, 540],
    [1024, 400],
    [768, 320],
    [390, 480],
    [320, 280],
  ]) {
    const menu = categoryMenuPages(groups, width, height);
    assert.ok(menu.columns >= 1 && menu.columns <= 6);
    for (const page of menu.pages) {
      assert.ok(page.length <= menu.columns);
      for (const section of page) assert.ok(176 + section.links.length * 36 <= height);
    }
    assert.deepEqual(
      menu.pages.flatMap((page) =>
        page.flatMap((section) => section.links.map((link) => link.id)),
      ),
      expected,
    );
  }
  assert.equal(groups[0].children.length, 19);
});

test('leaf categories and empty category lists remain navigable', () => {
  const menu = categoryMenuPages([{ id: 7, name: 'Accessories' }], 390, 480);
  assert.deepEqual(menu.pages[0][0].links, [{ id: 7, name: 'Shop all Accessories' }]);
  assert.equal(categoryMenuPages([], 1440, 540).pages.length, 0);
});

test('Meesho-style navigation groups reuse saved IDs and split ethnic from western wear', () => {
  const categories = [
    {
      id: 11,
      name: 'Women Wear',
      children: [
        { id: 21, name: 'Ethnic Wear' },
        { id: 26, name: 'Sarees' },
        { id: 22, name: 'Western Wear' },
        { id: 23, name: 'Bottom Wear' },
      ],
    },
    { id: 12, name: 'Mens Wear' },
    { id: 13, name: 'Kids & Toys' },
    { id: 2, name: 'Home & Kitchen' },
    { id: 15, name: 'Diwali' },
    { id: 14, name: 'Beauty & Care' },
    { id: 19, name: 'Health & Care' },
    {
      id: 3,
      name: 'Accessories',
      children: [
        { id: 50, name: 'Jewellery' },
        { id: 46, name: 'Mobiles & Accessories' },
      ],
    },
    { id: 17, name: 'Bags' },
    { id: 4, name: 'Footwear' },
  ];
  const before = JSON.stringify(categories);
  const nav = navbarCategories(categories);
  assert.equal(nav.length, 7);
  assert.deepEqual(
    nav.map((group) => group.name),
    [
      'Women Ethnic',
      'Women Western',
      'Men',
      'Kids',
      'Home & Kitchen',
      'Beauty & Health',
      'Jewellery & Accessories',
    ],
  );
  const ids = (group) =>
    new URL(group.href, 'https://example.test').searchParams.get('category_ids');
  assert.equal(ids(nav[0]), '21,26');
  assert.equal(ids(nav[1]), '22,23');
  assert.equal(ids(nav[4]), '2,15');
  assert.equal(ids(nav[6]), '50,17,4');
  assert.equal(nav[2].children[0].id, 12);
  assert.equal(JSON.stringify(categories), before);
});

test('a custom-only catalog retains real category links as its navigation fallback', () => {
  const categories = [{ id: 901, name: 'Custom collection' }];
  assert.equal(navbarCategories(categories)[0].id, 901);
  assert.deepEqual(navbarCategories([]), []);
});

test('imported Meesho hierarchy uses actual departments and preserves all subcategory IDs', () => {
  const roots = [
    'Books',
    'Women Western',
    'Men',
    'Kids',
    'Home & Kitchen',
    'Beauty & Health',
    'Jewellery & Accessories',
    'Women Ethnic',
  ].map((name, index) => ({
    id: index + 100,
    name,
    children: [{ id: index + 200, name: 'Existing subcategory' }],
  }));
  const navigation = navbarCategories(roots);
  assert.equal(navigation.length, 7);
  assert.equal(navigation[0].name, 'Women Ethnic');
  assert.equal(navigation[1].name, 'Women Western');
  assert.ok(navigation.every((group) => typeof group.id === 'number'));
  assert.equal(navigation[0].children[0].id, 207);
});
