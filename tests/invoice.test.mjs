import test from 'node:test';
import assert from 'node:assert/strict';
import { invoiceLink } from '../lib/invoice.mjs';

test('invoice link only for shipments the API marks available', () => {
  assert.deepEqual(invoiceLink({ id: 12, invoice_available: true }), {
    path: '/orders/customer/shipments/12/invoice/',
    name: 'invoice-D2C-SO-12.pdf',
  });
  assert.equal(invoiceLink({ id: 12, invoice_available: false }), null);
  assert.equal(invoiceLink({ id: 12 }), null);
  assert.equal(invoiceLink({ id: '../1', invoice_available: true }), null);
  assert.equal(invoiceLink(null), null);
});
