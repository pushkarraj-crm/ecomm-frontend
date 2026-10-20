import { orderedCategories } from './categories.mjs';

// Page menu sections to the available viewport instead of adding scrollbars.
export function categoryMenuPages(groups, width, height) {
  const columns = Math.max(1, Math.min(6, Math.floor((width - 24) / 170)));
  const rows = Math.max(1, Math.floor((height - 176) / 36));
  const sections = groups.flatMap((group) => {
    const children = group.children?.length
      ? group.children
      : [{ id: group.id, name: `Shop all ${group.name}` }];
    return Array.from({ length: Math.ceil(children.length / rows) }, (_, index) => ({
      ...group,
      key: `${group.id}-${index}`,
      continued: index > 0,
      links: children.slice(index * rows, (index + 1) * rows),
    }));
  });
  return {
    columns,
    pages: Array.from({ length: Math.ceil(sections.length / columns) }, (_, index) =>
      sections.slice(index * columns, (index + 1) * columns),
    ),
  };
}

// Navigation groups reference the saved taxonomy; product assignments stay intact.
export function navbarCategories(categories) {
  if (categories.some((category) => category.name === 'Women Ethnic')) {
    return orderedCategories(categories).slice(0, 7);
  }
  const root = (name) =>
    categories.find((category) => category.name.toLowerCase() === name.toLowerCase());
  const women = root('Women Wear');
  const accessories = root('Accessories');
  const ethnic = (women?.children || []).filter((group) =>
    /ethnic|saree/i.test(group.name),
  );
  const western = (women?.children || []).filter((group) =>
    /western|bottom|outer|lingerie|sleep/i.test(group.name),
  );
  const fashion = (accessories?.children || []).filter((group) =>
    /^(jewellery|men's accessories|watches|fashion|hair accessories)$/i.test(
      group.name,
    ),
  );
  const groups = [
    ['women-ethnic', 'Women Ethnic', ethnic, ethnic],
    ['women-western', 'Women Western', western, western],
    ['men', 'Men', [root('Mens Wear')], root('Mens Wear')?.children],
    ['kids', 'Kids', [root('Kids & Toys')], root('Kids & Toys')?.children],
    [
      'home',
      'Home & Kitchen',
      [root('Home & Kitchen'), root('Diwali')],
      [
        ...(root('Home & Kitchen')?.children || []),
        ...(root('Diwali')?.children || []),
      ],
    ],
    [
      'beauty',
      'Beauty & Health',
      [root('Beauty & Care'), root('Health & Care')],
      [...(root('Beauty & Care')?.children || []), root('Health & Care')],
    ],
    [
      'accessories',
      'Jewellery & Accessories',
      [...fashion, root('Bags'), root('Footwear')],
      [...fashion, root('Bags'), root('Footwear')],
    ],
  ]
    .map(([id, name, sources, children]) => {
      const ids = sources.filter(Boolean).map((category) => category.id);
      const columns = (children || []).filter(Boolean);
      return {
        id,
        name,
        children: columns.length ? columns : sources.filter(Boolean),
        categoryIds: ids,
        href: `/shop/?category_ids=${encodeURIComponent(ids.join(','))}`,
      };
    })
    .filter((group) => group.categoryIds.length);
  return groups.length ? groups : orderedCategories(categories).slice(0, 7);
}
