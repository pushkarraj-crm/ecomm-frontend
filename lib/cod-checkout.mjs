import { request } from './api.mjs';
export async function createCODOrder(details) {
  const digest = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(JSON.stringify(details)),
  );
  const fingerprint = Array.from(new Uint8Array(digest), (value) =>
    value.toString(16).padStart(2, '0'),
  ).join('');
  let attempt;
  try {
    attempt = JSON.parse(sessionStorage.getItem('marketplace_cod_attempt') || 'null');
  } catch {}
  if (!attempt || attempt.fingerprint !== fingerprint) {
    attempt = { fingerprint, idempotency_key: crypto.randomUUID() };
    sessionStorage.setItem('marketplace_cod_attempt', JSON.stringify(attempt));
  }
  const order = await request('/orders/cod/checkout/', {
    method: 'POST',
    body: { ...details, idempotency_key: attempt.idempotency_key },
  });
  if (
    !order.order_id ||
    order.payment_method !== 'cod' ||
    order.payment_status !== 'pending' ||
    order.order_status !== 'pending'
  )
    throw new Error(
      'COD order confirmation is incomplete. Check My orders before retrying.',
    );
  sessionStorage.setItem('marketplace_confirmed_cod_order', String(order.order_id));
  if (order.order_number)
    sessionStorage.setItem(
      'marketplace_order_reference',
      JSON.stringify({ id: String(order.order_id), number: order.order_number }),
    );
  sessionStorage.removeItem('marketplace_cod_attempt');
  return order;
}
