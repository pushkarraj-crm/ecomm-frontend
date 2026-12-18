export function orderPaymentLabel(order) {
  const status = order.payment_status || order.status;
  if (status === 'refunded') return 'Refunded';
  if (status === 'partially_refunded') return 'Partially refunded';
  if (order.payment_method === 'cod') {
    if (status !== 'paid' && ['cancelled','canceled'].includes(orderStage(order))) return 'Cash on Delivery · Cancelled';
    return status === 'paid' ? 'Cash on Delivery · Paid' : 'COD — Collect on delivery';
  }
  if (status === 'paid') return 'Paid online';
  if (status === 'failed') return 'Online payment failed';
  return status === 'pending' ? 'Online payment pending' : 'Payment status unavailable';
}

export function orderItemName(item) {
  return item.product?.name || item.product_name || (typeof item.product === 'string' && item.product) || 'Product';
}

export function shipmentStage(part) {
  return part.status === 'pending' && part.accepted_at ? 'accepted' : part.status || 'pending';
}

export function orderItems(order) {
  const items = (order.seller_orders || []).flatMap((part) => part.items || []);
  return items.length ? items : order.items || [];
}

export function orderStage(order) {
  const stages = new Set((order.seller_orders || []).map(shipmentStage));
  if (stages.size === 1) return [...stages][0];
  if (stages.size > 1) return 'multiple_shipments';
  return order.order_status || order.status || 'pending';
}

export function matchesOrder(order, search, filter) {
  const parts = order.seller_orders || [];
  const stages = parts.length ? parts.map(shipmentStage) : [orderStage(order)];
  const term = search.trim().toLowerCase();
  const matches = [order.order_number, order.id, ...orderItems(order).map(orderItemName)]
    .some((value) => String(value ?? '').toLowerCase().includes(term));
  if (!matches) return false;
  if (filter === 'Refunds') return parts.some((part) => part.refund_status) ||
    [order.status, order.payment_status].some((status) => ['refunded', 'partially_refunded'].includes(status));
  if (filter === 'Active') return stages.some((stage) => ['pending','accepted','processing','confirmed','shipped','out_for_delivery'].includes(stage));
  if (filter === 'Cancelled') return stages.some((stage) => ['cancelled', 'canceled'].includes(stage));
  return filter === 'All' || stages.includes(filter.toLowerCase());
}
