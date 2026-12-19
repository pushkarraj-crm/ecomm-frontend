import test from 'node:test';
import assert from 'node:assert/strict';
import { matchingOrderProduct, reviewState, orderProductId, orderVariant, orderStage, orderPaymentLabel, matchesOrder, orderItems } from '../lib/order-view.mjs';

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

test('resolve ordered product independently of order line and variant IDs', () => {
  assert.equal(orderProductId({id: 44, product_id: 8, variant_id: 20}), '8');
  assert.equal(orderProductId({product: {id: 8}}), '8');
  assert.equal(orderProductId({id: 44, product: 'Tank top'}), '');
});
test('choose the purchased variant before the first catalog colour', () => {
  const product = {variants: [{id: 19, color: 'Pink'}, {id: 20, color: 'White', size: 'Free Size'}]};
  assert.equal(orderVariant({variant_label: 'White / Free Size'}, product).id, 20);
  assert.equal(orderVariant({variant_id: '19', color: 'White'}, product).id, 19);
});

test('review controls are visible before delivery and active after delivery', () => {
  assert.equal(reviewState({status:'pending'}), 'waiting');
  assert.equal(reviewState({status:'shipped'}), 'waiting');
  assert.equal(reviewState({status:'Delivered'}), 'ready');
  assert.equal(reviewState({status:'returned', delivered_at:'2026-12-12'}), 'ready');
  assert.equal(reviewState({status:'cancelled'}), 'hidden');
});
test('missing product ID only resolves from a unique matching title', () => {
  const item = {product_name:'Pillow'};
  const product = {id:42, name:'Pillow'};
  assert.equal(matchingOrderProduct(item,[product]), product);
  assert.equal(matchingOrderProduct(item,[product,{...product,id:43}]), null);
  assert.equal(matchingOrderProduct(item,[]), null);
});
