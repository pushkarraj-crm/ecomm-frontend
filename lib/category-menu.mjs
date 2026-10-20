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
