// What a product card's Add/Buy buttons should do for this product's variants.
export const inStock = (variant) => Number(variant?.stock) > 0;

export function variantLabel(variant) {
  return [variant?.size, variant?.color].filter(Boolean).join(' / ') || 'Standard';
}

export function cardChoice(product) {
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
