// What a product card's Add/Buy buttons should do for this product's variants.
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
  if (available.length === 1) return { kind: 'single', variant: available[0] };
  return {
    kind: 'choose',
    options: variants.map((variant) => ({
      variant,
      label: variantLabel(variant),
      disabled: !inStock(variant),
    })),
  };
}
