import { selectedCategoryIds } from './categories.mjs';

// '' = relevance: the server's default order (quality band first, then newest).
export const RELEVANCE = '';
export const SORTS = [
  { value: RELEVANCE, label: 'Relevance' },
  { value: 'newest', label: 'Newest first' },
  { value: 'price_asc', label: 'Price — low to high' },
  { value: 'price_desc', label: 'Price — high to low' },
];

const inr = (n) => '₹' + Number(n).toLocaleString('en-IN');

export function appliedFilters(query, categoryName) {
  const out = selectedCategoryIds(query).map((id) => ({
    key: 'category_ids',
    value: id,
    label: categoryName(id) || 'Selected category',
  }));
  const min = query.get('min_price'),
    max = query.get('max_price');
  if (min || max)
    out.push({
      key: 'price',
      value: '',
      label: min && max ? `${inr(min)} – ${inr(max)}` : max ? `Under ${inr(max)}` : `${inr(min)} and above`,
    });
  const rating = query.get('min_rating');
  if (rating) out.push({ key: 'min_rating', value: rating, label: `${rating}★ & above` });
  for (const key of ['color', 'size'])
    if (query.get(key)) out.push({ key, value: query.get(key), label: query.get(key) });
  if (query.get('in_stock') === 'true') out.push({ key: 'in_stock', value: 'true', label: 'In stock' });
  return out;
}

export function removeFilter(query, key, value) {
  const next = new URLSearchParams(query);
  next.delete('page');
  if (key === 'category_ids') {
    const rest = selectedCategoryIds(next).filter((id) => id !== String(value));
    next.delete('category');
    if (rest.length) next.set('category_ids', rest.join(','));
    else next.delete('category_ids');
  } else if (key === 'price') {
    next.delete('min_price');
    next.delete('max_price');
  } else next.delete(key);
  return next;
}
