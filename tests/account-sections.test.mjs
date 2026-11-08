import test from 'node:test';
import assert from 'node:assert/strict';
import { accountHref, accountSection, sectionLabel, splitName } from '../lib/account-sections.mjs';

test('account routes accept only known sections', () => {
  assert.equal(accountSection([]), '');
  assert.equal(accountSection(['refunds']), 'refunds');
  assert.equal(accountSection(['nope']), null);
  assert.equal(accountSection(['profile', 'x']), null);
});

test('menu links reuse existing pages', () => {
  assert.equal(accountHref({ slug: 'password' }), '/account/password/');
  assert.equal(accountHref({ href: '/wishlist/' }), '/wishlist/');
  assert.equal(sectionLabel('refund-details'), 'Refund details (UPI / bank for COD)');
});

test('names split into first and last', () => {
  assert.deepEqual(splitName('Riya  Sharma Rao'), { first: 'Riya', last: 'Sharma Rao' });
  assert.deepEqual(splitName(''), { first: '', last: '' });
});
