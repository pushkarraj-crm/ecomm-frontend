// Customer account area: menu groups and the URL of each section (/account/<slug>/).
// `href` items open an existing page instead of an account section.
export const ACCOUNT_GROUPS = [
  { title: 'My orders', items: [{ label: 'My orders', href: '/my-order-history/' }] },
  {
    title: 'Account settings',
    items: [
      { slug: 'profile', label: 'Profile information' },
      { slug: 'addresses', label: 'Manage addresses' },
      { slug: 'password', label: 'Change password' },
    ],
  },
  {
    title: 'Payments & refunds',
    items: [
      { slug: 'refunds', label: 'Refund status' },
      { slug: 'refund-details', label: 'Refund details (UPI / bank for COD)' },
    ],
  },
  {
    title: 'My stuff',
    items: [
      { slug: 'coupons', label: 'My coupons' },
      { slug: 'reviews', label: 'My reviews & ratings' },
      { label: 'My wishlist', href: '/wishlist/' },
    ],
  },
  { title: 'Help', items: [{ label: 'Help centre & tickets', href: '/help-center/' }] },
];
export const ACCOUNT_SECTIONS = ACCOUNT_GROUPS.flatMap((g) => g.items)
  .filter((item) => item.slug)
  .map((item) => item.slug);
export const accountHref = (item) => item.href || `/account/${item.slug}/`;
// The route's optional catch-all: [] is the account home, one known slug is a section, else null (404).
export function accountSection(parts = []) {
  if (!parts.length) return '';
  return parts.length === 1 && ACCOUNT_SECTIONS.includes(parts[0]) ? parts[0] : null;
}
export function sectionLabel(slug) {
  return ACCOUNT_GROUPS.flatMap((g) => g.items).find((i) => i.slug === slug)?.label || 'Profile information';
}
export function splitName(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  return { first: parts[0] || '', last: parts.slice(1).join(' ') };
}
