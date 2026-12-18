import test from 'node:test';
import assert from 'node:assert/strict';
import { orderStage, orderPaymentLabel, matchesOrder, orderItems } from '../lib/order-view.mjs';

const split = {
  order_number: 'PM-42',
  seller_orders: [
    { status: 'delivered', items: [{ product: { name: 'Blue tee' } }] },
    { status: 'pending', accepted_at: '2026-12-12', items: [{ product_name: 'Pillow' }] },
  ],
};

test('split orders search every shipment and match both applicable filters', () => {
  assert.equal(orderStage(split), 'multiple_shipments');
  assert.equal(orderItems(split).length, 2);
  assert.ok(matchesOrder(split, ' PM-42 ', 'All'));
  assert.ok(matchesOrder(split, 'PILLOW', 'Active'));
  assert.ok(matchesOrder(split, 'blue', 'Delivered'));
  assert.ok(!matchesOrder(split, '', 'Cancelled'));
  assert.ok(!matchesOrder(split, 'absent', 'All'));
});

test('cancelled COD and refunds display their actual state', () => {
  const order = {payment_method:'cod', seller_orders:[{status:'cancelled'}]};
  assert.ok(matchesOrder(order, '', 'Cancelled'));
  assert.match(orderPaymentLabel(order), /Cancelled/);
  assert.ok(!matchesOrder(order, '', 'Active'));
  assert.ok(matchesOrder({status:'partially_refunded'}, '', 'Refunds'));
  assert.equal(orderPaymentLabel({payment_status:'refunded'}), 'Refunded');
});

test('history without a shipment uses order-level items and status', () => {
  const order = {order_status:'delivered', items:[{product:'Desk lamp'}]};
  assert.ok(matchesOrder(order, 'lamp', 'Delivered'));
  assert.equal(orderPaymentLabel({status:'paid'}), 'Paid online');
});
