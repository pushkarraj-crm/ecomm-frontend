import { request } from './api.mjs';
export async function createPayUOrder(details) {
  const order = await request('/orders/payu/checkout/', {
    method: 'POST',
    body: details,
  });
  if (
    !order.order_id ||
    order.payment?.provider !== 'payu' ||
    order.payment?.mode !== 'test' ||
    order.payment?.action !== 'https://test.payu.in/_payment' ||
    !order.payment?.fields?.hash
  )
    throw new Error('The server returned incomplete test payment details.');
  return order;
}
export async function verifyPayUOrder(orderId) {
  const result = await request('/orders/payu/verify/', {
    method: 'POST',
    body: { order_id: orderId },
  });
  if (
    result.status !== 'paid' ||
    String(result.order_id) !== String(orderId) ||
    result.mode !== 'test'
  )
    throw new Error('Payment has not been verified. Check My orders before retrying.');
  sessionStorage.setItem('marketplace_verified_order', String(orderId));
  if (result.order_number)
    sessionStorage.setItem(
      'marketplace_order_reference',
      JSON.stringify({ id: String(orderId), number: result.order_number }),
    );
  return orderId;
}
export function checkedPayUFields(order) {
  if (
    order?.payment?.provider !== 'payu' ||
    order.payment.mode !== 'test' ||
    order.payment.action !== 'https://test.payu.in/_payment'
  )
    throw new Error('Only test payments are enabled.');
  const allowed = [
    'key',
    'txnid',
    'amount',
    'productinfo',
    'firstname',
    'email',
    'phone',
    'surl',
    'furl',
    'hash',
  ];
  const fields = Object.fromEntries(
    allowed.map((key) => [key, order.payment.fields?.[key]]),
  );
  if (allowed.some((key) => typeof fields[key] !== 'string' || !fields[key]))
    throw new Error('Payment details are incomplete.');
  return fields;
}
