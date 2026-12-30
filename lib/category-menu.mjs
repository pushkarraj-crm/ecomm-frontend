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

// Promote existing catalog branches without moving products or duplicating categories.
const homepageGroups = [
  ['Mobiles & Tablets', '📱', ['Accessories/Mobiles & Accessories']],
  ['Computers & Electronics', '💻', ['Accessories/Computer Accessories', 'Accessories/Electronics & Accessories']],
  ['Audio, Cameras & Wearables', '🎧', ["Accessories/Audio Device's", 'Accessories/Camera & Photography', 'Accessories/Watches/Smart Watches & Fitness Bands']],
  ['Small Appliances', '⚡', ['Home & Kitchen/Kitchen Appliances', 'Home & Kitchen/Water Purifiers & Accessories']],
  ['Fashion Accessories', '💎', ['Accessories/Jewellery', 'Accessories/Watches', "Accessories/Men's Accessories", 'Accessories/Fashion']],
  ['Luggage & Travel', '🧳', ['Bags/Travel Bags & Gym Bags']],
  ['Home & Furnishings', '🏡', ['Home & Kitchen/Bathroom & Linen Accessories', 'Diwali/Wall Decor', 'Diwali/Showpieces & Decor Items']],
  ['Kitchen & Dining', '🍳', ['Home & Kitchen/Kitchen Tools & Accessories', 'Home & Kitchen/Tableware & Dining', 'Home & Kitchen/Cookware']],
  ['Furniture', '🛋️', ['Diwali/Home Furniture']],
  ['Home Improvement', '🛠️', ['Accessories/Tools & Hardware', 'Home & Kitchen/Cleaning Essentials']],
  ['Baby Care', '🍼', ['Kids & Toys/Baby Care', 'Kids & Toys/Baby Wear']],
  ['Grocery & Household', '🛒', ['Home & Kitchen/Food & Pantry', 'Home & Kitchen/Cleaning Essentials']],
  ['Books', '📚', ['Stationery & Office/Books']],
  ['Automotive', '🚗', ['Accessories/Car & Bike Accessories']],
  ['Festive Décor & Gifting', '🎁', ['Diwali/Diwali Decorative Items', 'Diwali/Party Celebration']],
];

function branchAt(categories, path) {
  let node;
  for (const name of path.split('/')) {
    node = categories.find((item) => item.name.trim().toLowerCase() === name.toLowerCase());
    if (!node) return null;
    categories = node.children || [];
  }
  return node;
}

export function homepageCategoryGroups(categories) {
  const rootNames = new Set(categories.map((item) => item.name.trim().toLowerCase()));
  return homepageGroups.flatMap(([name, symbol, paths]) => {
    if (rootNames.has(name.toLowerCase())) return [];
    const branches = paths.map((path) => branchAt(categories, path)).filter(Boolean);
    if (!branches.length) return [];
    const ids = [...new Set(branches.map(({ id }) => id))];
    return [{
      id: `home-group-${name}`,
      name,
      symbol,
      href: ids.length === 1 ? categoryUrl(branches[0]) : `/shop/?category_ids=${ids.join(',')}`,
    }];
  });
}
