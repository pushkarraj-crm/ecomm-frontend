import { request } from './api.mjs';
let sdkPromise;
export function loadCashfreeScript() {
  if (window.Cashfree) return Promise.resolve();
  if (!sdkPromise)
    sdkPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://sdk.cashfree.com/js/v3/cashfree.js';
      script.async = true;
      function fail() {
        sdkPromise = null;
        script.remove();
        reject(new Error('Cashfree test checkout could not load. Please retry.'));
      }
      script.onload = () => (window.Cashfree ? resolve() : fail());
      script.onerror = fail;
      document.head.appendChild(script);
    });
  return sdkPromise;
}
export async function verifyCashfreeOrder(orderId) {
  const result = await request('/orders/cashfree/verify/', {
    method: 'POST',
    body: { order_id: orderId },
  });
  if (
    result.status !== 'paid' ||
    String(result.order_id) !== String(orderId) ||
    result.mode !== 'sandbox'
  )
    throw new Error(
      'The server has not verified this test payment. Check My orders before trying again.',
    );
  sessionStorage.setItem('marketplace_verified_order', String(orderId));
  return orderId;
}
export async function createCashfreeOrder(details) {
  const order = await request('/orders/cashfree/checkout/', {
    method: 'POST',
    body: details,
  });
  const payment = order.payment;
  if (
    !order.order_id ||
    payment?.provider !== 'cashfree' ||
    payment.mode !== 'sandbox' ||
    (order.order_status !== 'paid' && !payment.payment_session_id)
  )
    throw new Error('The server returned incomplete test payment details.');
  return order;
}
export async function payCashfreeOrder(order, cashfree, component) {
  if (order.payment?.mode !== 'sandbox' || order.payment?.provider !== 'cashfree')
    throw new Error('Only sandbox payments are enabled.');
  if (order.order_status === 'paid') return verifyCashfreeOrder(order.order_id);
  if (!cashfree?.pay || !component)
    throw new Error('Select and complete a payment method on this page.');
  await cashfree.pay({
    paymentMethod: component,
    paymentSessionId: order.payment.payment_session_id,
  });
  try {
    return await verifyCashfreeOrder(order.order_id);
  } catch (error) {
    throw new Error(
      'Test payment is not confirmed. Check My orders before trying again. ' +
        error.message,
    );
  }
}
export async function payWithCashfree(details, embedded) {
  if (!embedded?.cashfree || !embedded?.component)
    throw new Error('Complete the payment form on the checkout page.');
  const order = await createCashfreeOrder(details);
  return payCashfreeOrder(order, embedded.cashfree, embedded.component);
}
