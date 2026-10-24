// Whole-percent discount of price vs MRP; 0 when either is missing or MRP <= price.
export function discountPercent(price, mrp) {
  const p = Number(price), m = Number(mrp);
  if (!(p > 0) || !(m > p)) return 0;
  return Math.round((1 - p / m) * 100);
}
