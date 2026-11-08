import test from 'node:test';
import assert from 'node:assert/strict';
import { payoutBody, refundHeadline } from '../lib/refunds.mjs';

test('refund headline follows the API status', () => {
  assert.equal(refundHeadline({ status: 'initiated' }), 'Refund initiated');
  assert.equal(refundHeadline({ status: 'credited' }), 'Credited');
  assert.match(refundHeadline({ status: 'rejected' }), /not approved/);
  assert.equal(refundHeadline(null), '');
});

test('COD refund details are validated before sending', () => {
  assert.deepEqual(payoutBody({ method: 'upi', upi: ' me@okaxis ' }), {
    body: { method: 'upi', upi: 'me@okaxis' },
  });
  assert.ok(payoutBody({ method: 'upi', upi: 'me.okaxis' }).error);
  const bank = {
    method: 'bank',
    account_name: 'A B',
    account_number: '123456789012',
    confirm_account_number: '123456789012',
    ifsc: 'hdfc0001234',
  };
  assert.deepEqual(payoutBody(bank).body, {
    method: 'bank',
    account_name: 'A B',
    account_number: '123456789012',
    ifsc: 'HDFC0001234',
  });
  assert.match(payoutBody({ ...bank, account_number: '12345678' }).error, /9 to 18/);
  assert.match(payoutBody({ ...bank, confirm_account_number: '1' }).error, /match/);
  assert.match(payoutBody({ ...bank, ifsc: 'HDFC1001234' }).error, /IFSC/);
  assert.ok(payoutBody({}).error);
});
