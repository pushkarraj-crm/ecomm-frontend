import { media, productImages } from './api.mjs';
export const categoryOrder = [
  'Women Wear',
  'Mens Wear',
  'Kids & Toys',
  'Beauty & Care',
  'Accessories',
  'Home & Kitchen',
  'Diwali',
  'Stationery & Office',
  'Bags',
  'Footwear',
  'Pet World',
  'Health & Care',
  'Sports',
];
export const meeshoCategoryOrder = [
  'Women Fashion',
  'Women Ethnic',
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
export function orderedCategories(categories) {
  const order = categories.some((category) => ['Women Ethnic', 'Women Fashion'].includes(category.name))
    ? meeshoCategoryOrder
    : categoryOrder;
  const ranks = new Map(order.map((name, index) => [name.toLowerCase(), index]));
  return [...categories].sort(
    (a, b) =>
      (ranks.get(a.name.toLowerCase()) ?? 999) -
        (ranks.get(b.name.toLowerCase()) ?? 999) || a.name.localeCompare(b.name),
  );
}
export function categoryPath(categories, id, parents = []) {
  for (const category of categories) {
    const path = [...parents, category];
    if (String(category.id) === String(id)) return path;
    const found = categoryPath(category.children || [], id, path);
    if (found.length) return found;
  }
  return [];
}
export function matchesCategory(category, term) {
  const needle = term.trim().toLowerCase();
  return (
    !needle ||
    category.name.toLowerCase().includes(needle) ||
    (category.children || []).some((child) => matchesCategory(child, needle))
  );
}
const categoryIcons = new Map(Object.entries({
  'women wear': 'woman_fashion',
  'women fashion': 'woman_fashion',
  'women clothing': 'woman_fashion',
  'women ethnic': 'woman_fashion',
  'women western': 'woman_fashion',
  'mens wear': 'man',
  'men wear': 'man',
  'men fashion': 'man',
  'men clothing': 'man',
  'mens clothing': 'man',
  'men': 'man',
  'kids & toys': 'kids',
  'kids': 'kids',
  'kids clothing': 'kids',
  'toys': 'kids',
  'beauty & care': 'beauty-product',
  'beauty & personal care': 'beauty-product',
  'beauty & makeup': 'beauty-product',
  'beauty & health': 'beauty-product',
  'personal care': 'beauty-product',
  'home & kitchen': 'home',
  'home & living': 'home',
  'home utility': 'home',
  'books': 'book',
  'stationery & office': 'book',
  'office supplies & stationery': 'book',
  'office supplies & stationary': 'book',
  'accessories': 'wristwatch',
  'watches': 'wristwatch',
  'bags': 'bags',
  'bags & footwear': 'bags',
  'footwear': 'footwear',
  'foot wear': 'footwear',
  'pet world': 'pet-food',
  'pet supplies': 'pet-food',
  'pet food': 'pet-food',
  'health & care': 'healthcare',
  'health & wellness': 'healthcare',
  'personal care & wellness': 'healthcare',
  'sports': 'sports',
  'sports & fitness': 'sports',
  'electronics': 'electronics',
  'consumer electronics': 'electronics',
  'appliances': 'electric-appliances',
  'tvs & large appliances': 'tv',
  'automotive': 'Auto_parts',
  'automotive accessories': 'Auto_parts',
  'car & motorbike': 'Auto_parts',
  'bags, luggage & travel accessories': 'travel-luggage',
  'luggage': 'travel-luggage',
  'kitchen utility': 'kitchen',
  'furniture': 'furniture',
  'tshirts': 'tshirt',
  't-shirts': 'tshirt',
  'jeans': 'jeans',
  'shoes': 'shoes',
  'televisions': 'tv',
  'tv': 'tv',
  'laptops': '030-laptop',
}));

// Seller categories can have multiple IDs and no public category page.
export function homeCategoryShortcuts(products) {
  const choices = [
    ['Baby Pillows', 'kids', ['Baby Pillow', 'Baby Pillows']],
    ['Tops & Tunics', 'tshirt'],
    ['Skirts', 'woman_fashion'],
    ['Ayurvedic Herbs & Tablets', 'healthcare'],
    ['Sexual Health Capsules', 'healthcare'],
  ];
  return choices.flatMap(([name, icon, names = [name]]) => {
    const ids = [...new Set(products
      .filter((p) => p.category && names.includes(p.category_name))
      .map((p) => p.category))];
    if (!ids.length) return [];
    return [{
      id: `shortcut-${name}`,
      name,
      icon: `/category-icons/${icon}.png`,
      href: `/shop/?category_ids=${ids.join(',')}`,
    }];
  });
}

export function categoryIcon(name) {
  const key = name.trim().toLowerCase();
  if (key === 'diwali') return '/category-icons/diwali.svg';
  const icon = categoryIcons.get(key);
  return icon ? `/category-icons/${icon}.png` : '';
}

export function categoryIllustration(name) {
  const n = name.toLowerCase();
  if (n === 'gaming') return 'gaming';
  if (/ethnic|saree|kurti/.test(n)) return 'ethnic';
  if (/western|dress/.test(n)) return 'dress';
  if (/electro|mobile/.test(n)) return 'electronics';
  if (/jewell/.test(n)) return 'jewellery';
  if (/car|motorbike/.test(n)) return 'car';
  if (/grocery|food/.test(n)) return 'grocery';
  if (/musical|instrument/.test(n)) return 'music';
  if (/women|^men$|mens|fashion|wear/.test(n) && !n.includes('foot')) return 'shirt';
  if (/beauty|health/.test(n)) return 'beauty';
  if (/kid|toy/.test(n)) return 'toys';
  if (/kitchen|home|decor/.test(n)) return 'home';
  if (/diwali|light/.test(n)) return 'diwali';
  if (/stationery|office|book/.test(n)) return 'books';
  if (/bag/.test(n)) return 'bag';
  if (/foot|shoe/.test(n)) return 'shoe';
  if (/pet/.test(n)) return 'pet';
  if (/sport/.test(n)) return 'sports';
  return 'accessories';
}
export function categorySuggestions(categories, term, limit = 6) {
  const needle = term.trim().toLowerCase();
  if (needle.length < 2) return [];
  const matches = [];
  function visit(nodes, parents = []) {
    for (const category of nodes) {
      const name = category.name.toLowerCase();
      if (name.includes(needle))
        matches.push({
          ...category,
          breadcrumb: parents.map((parent) => parent.name).join(' / '),
          rank: name === needle ? 0 : name.startsWith(needle) ? 1 : 2,
        });
      visit(category.children || [], [...parents, category]);
    }
  }
  visit(categories);
  return matches
    .sort(
      (a, b) =>
        a.rank - b.rank ||
        a.name.localeCompare(b.name) ||
        a.breadcrumb.localeCompare(b.breadcrumb),
    )
    .slice(0, limit);
}
export function selectedCategoryIds(query) {
  const value = query.get('category_ids') || query.get('category') || '';
  return [...new Set(value.split(',').filter((id) => /^[1-9]\d*$/.test(id)))];
}
export function categoryBranchIds(category) {
  return [String(category.id), ...(category.children || []).flatMap(categoryBranchIds)];
}
// Photo per category id: its own image, else the first product image found in its branch, else ''.
export function categoryPhotos(categories, products = []) {
  const photos = {};
  for (const category of categories) {
    const ids = new Set(categoryBranchIds(category));
    photos[category.id] =
      media(category.image) ||
      products
        .filter((product) => product.category != null && ids.has(String(product.category)))
        .map((product) => productImages(product)[0])
        .find(Boolean) ||
      '';
  }
  return photos;
}
export function toggleCategoryBranch(categories, selected, id) {
  const target = String(id),
    path = categoryPath(categories, target);
  if (!path.length) return selected;
  const next = new Set(selected.map(String)),
    ancestorIndex = path.findIndex((category) => next.has(String(category.id)));
  if (ancestorIndex >= 0) {
    next.delete(String(path[ancestorIndex].id));
    // Retain siblings when unchecking one child of a selected parent.
    for (let i = ancestorIndex; i < path.length - 1; i++)
      for (const sibling of path[i].children || [])
        if (String(sibling.id) !== String(path[i + 1].id)) next.add(String(sibling.id));
  } else {
    for (const descendant of categoryBranchIds(path.at(-1))) next.delete(descendant);
    next.add(target);
  }
  return [...next];
}

export function categoryBySlug(categories, slug) {
  for (const category of categories) {
    if (category.slug === slug) return category;
    const found = categoryBySlug(category.children || [], slug);
    if (found) return found;
  }
  return null;
}

export function categoryUrl(category) {
  return category?.slug
    ? `/category/${encodeURIComponent(category.slug)}/`
    : `/shop/?category=${encodeURIComponent(category?.id || '')}`;
}

export function catalogLocation(categories, query) {
  const next = new URLSearchParams(query);
  const ids = selectedCategoryIds(next);
  if (!next.has('seller') && ids.length === 1) {
    const category = categoryPath(categories, ids[0]).at(-1);
    if (category?.slug) {
      next.delete('category');
      next.delete('category_ids');
      if (next.get('page') === '1') next.delete('page');
      const search = next.toString();
      return categoryUrl(category) + (search ? '?' + search : '');
    }
  }
  return '/shop/' + (next.toString() ? '?' + next : '');
}
