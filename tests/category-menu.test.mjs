import assert from 'node:assert/strict';
import test from 'node:test';
import { categoryMenuPages } from '../lib/category-menu.mjs';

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
