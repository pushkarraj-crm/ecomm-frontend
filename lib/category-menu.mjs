import { categoryUrl, orderedCategories } from './categories.mjs';

// Mega-menu columns that fit the viewport: one column per sub-category (never split),
// only as many columns as fit, links capped to the rows that fit. A truncated column
// gets `more: true` so the UI can end it with a "More…" link to that sub-category.
export function categoryMenuColumns(groups, width, height) {
  const columns = Math.max(1, Math.min(6, Math.floor((width - 24) / 170)));
  const rows = Math.max(1, Math.floor((height - 176) / 36));
  const sections = groups.slice(0, columns).map((group) => {
    const children = group.children?.length
      ? group.children
      : [{ id: group.id, name: `Shop all ${group.name}` }];
    const more = children.length > rows;
    // the "More…" link takes the last row of a truncated column
    return { ...group, key: String(group.id), links: more ? children.slice(0, Math.max(rows - 1, 0)) : children, more };
  });
  return { columns, sections };
}

// How many items (measured widths) fit in `available` px after reserving `reserve` px
// (the "View all" link), with `gap` px between items. Keeps order, never skips.
export function fitCount(widths, available, reserve = 0, gap = 0) {
  let used = reserve;
  let count = 0;
  for (const width of widths) {
    if (used + gap + width > available) break;
    used += gap + width;
    count += 1;
  }
  return count;
}

export function visibleMenuItems(items) {
  return items
    .filter((item) => item.name.trim().toLowerCase() !== 'sexual health capsules')
    .map((item) => item.children?.length
      ? { ...item, children: visibleMenuItems(item.children) }
      : item);
}

export function navbarCategories(categories) {
  return orderedCategories(visibleMenuItems(categories)).map((category) => ({
    ...category,
    children: category.children || [],
    href: categoryUrl(category),
  }));
}
