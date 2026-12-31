// Choose the stocked variant that matches the lowest price shown on the card.
import { awayText } from './product-info.mjs';
export const inStock = (variant) => Number(variant?.stock) > 0;

export function variantLabel(variant) {
  return [variant?.size, variant?.color].filter(Boolean).join(' / ') || 'Standard';
}

export function cardChoice(product) {
  // Seller on leave (only set by the product API, e.g. wishlist cards): no buttons.
  if (product?.seller_away_until)
    return { kind: 'away', text: awayText(product.seller_away_until) };
  // Hidden for low quality (also only set by the product API).
  if (product?.quality_blocked) return { kind: 'away', text: 'Currently unavailable' };
  const variants = product?.variants || [];
  const available = variants.filter(inStock);
  if (!available.length) return { kind: 'none' };
  const variant = available.reduce((selected, current) =>
    Number(current.price) < Number(selected.price) ? current : selected,
  );
  return { kind: 'single', variant };
}
