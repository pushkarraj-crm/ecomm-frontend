// Refund timeline labels and COD refund-detail checks (same rules as the backend serializer).
export const REFUND_STEPS = [
  ['requested', 'Requested'],
  ['approved', 'Approved'],
  ['initiated', 'Refund initiated'],
  ['credited', 'Credited'],
];
export const METHOD_LABELS = {
  original: 'Original payment method',
  upi: 'UPI',
  bank: 'Bank account',
};
export function refundHeadline(state) {
  if (!state) return '';
  if (state.status === 'rejected') return 'Refund request not approved';
  if (state.status === 'failed') return 'Refund failed — support will contact you';
  return REFUND_STEPS.find(([key]) => key === state.status)?.[1] || 'Refund';
}
const UPI = /^[A-Za-z0-9.\-_]{2,256}@[A-Za-z][A-Za-z0-9]{1,63}$/;
const IFSC = /^[A-Z]{4}0[A-Z0-9]{6}$/;
const ACCOUNT = /^[0-9]{9,18}$/;
// Returns { body } ready to POST, or { error } with a message for the customer.
export function payoutBody(form) {
  const method = form.method;
  if (method === 'upi') {
    const upi = String(form.upi || '').trim();
    return UPI.test(upi) ? { body: { method, upi } } : { error: 'Enter a UPI ID like name@bank.' };
  }
  if (method !== 'bank') return { error: 'Choose UPI or bank account.' };
  const account_name = String(form.account_name || '').trim();
  const account_number = String(form.account_number || '').trim();
  const ifsc = String(form.ifsc || '').trim().toUpperCase();
  if (!account_name) return { error: 'Enter the account holder name.' };
  if (!ACCOUNT.test(account_number)) return { error: 'Account number must be 9 to 18 digits.' };
  if (account_number !== String(form.confirm_account_number || '').trim())
    return { error: 'Account numbers do not match.' };
  if (!IFSC.test(ifsc)) return { error: 'Enter a valid 11-character IFSC.' };
  return { body: { method, account_name, account_number, ifsc } };
}
