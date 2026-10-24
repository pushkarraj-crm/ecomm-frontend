// Short customer-facing return sentence from backend return_policy / return_days.
export function returnText(product) {
  const p = product?.return_policy;
  if (p === 'no_return') return 'No returns';
  if (p === 'return_and_exchange' && Number(product.return_days) > 0)
    return `${Number(product.return_days)}-day return or exchange`;
  return 'Easy returns';
}
