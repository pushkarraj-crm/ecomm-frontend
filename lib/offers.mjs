export function offerText({ code, percent, minimum_subtotal }) {
  const min = Number(minimum_subtotal) || 0;
  const above = min > 0 ? ` on orders above ₹${min.toLocaleString('en-IN')}` : '';
  return `Extra ${percent}% off with ${code}${above}`;
}
