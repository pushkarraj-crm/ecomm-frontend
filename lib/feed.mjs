// DRF page-number paging: `next` is an absolute URL or null.
export function nextPageNumber(data) {
  if (!data?.next) return null;
  try {
    const page = Number(new URL(data.next, 'http://x').searchParams.get('page'));
    return Number.isInteger(page) && page > 0 ? page : null;
  } catch {
    return null;
  }
}
export function mergeProducts(current, incoming) {
  const seen = new Set(current.map((p) => p.id));
  return [...current, ...incoming.filter((p) => !seen.has(p.id) && seen.add(p.id))];
}
export function excludeProducts(items, ids) {
  if (!ids?.length) return items;
  const skip = new Set(ids.map(String));
  return items.filter((p) => !skip.has(String(p.id)));
}
