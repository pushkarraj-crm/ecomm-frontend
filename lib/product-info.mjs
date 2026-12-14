// Short customer-facing return sentence from backend return_policy / return_days.
export function returnText(product) {
  const p = product?.return_policy;
  if (p === 'no_return') return 'No returns';
  if (p === 'return_and_exchange' && Number(product.return_days) > 0)
    return `${Number(product.return_days)}-day return or exchange`;
  return 'Easy returns';
}

// Seller leave: planned leave ends at the IST midnight after its last day, so show that day.
export function awayText(until) {
  if (!until) return '';
  const day = new Date(new Date(until).getTime() - 1).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    timeZone: 'Asia/Kolkata',
  });
  return `Currently unavailable — seller is away until ${day}`;
}


export function heightText(product) {
  const details = product?.catalog_details || {};
  const height = details.height ?? details.product_height;
  const unit = details.dimension_unit || details.product_dimension_unit;
  return Number.isFinite(Number(height)) && Number(height) > 0 && unit
    ? `${Number(height)} ${unit === 'in' ? 'inch' : unit}` : '';
}
