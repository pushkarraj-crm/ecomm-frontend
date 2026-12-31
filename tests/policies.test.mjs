import test from 'node:test';
import assert from 'node:assert/strict';
import { policyPages, PLACEHOLDERS } from '../lib/policies.mjs';

const text = (p) =>
  [p.title, p.description, ...p.sections.flatMap((s) => [s.heading, ...s.paragraphs])].join('\n');

test('no template or old brand words', () => {
  for (const [slug, page] of Object.entries(policyPages)) {
    assert.doesNotMatch(text(page), /Unimart|Bootstrap/i, slug);
  }
  assert.deepEqual(Object.keys(policyPages).sort(), [
    'about', 'cancellation-policy', 'privacy-policy', 'return-policy', 'terms-policy',
  ]);
});
test('legal pages carry placeholders', () => {
  for (const slug of ['terms-policy', 'privacy-policy']) {
    const t = text(policyPages[slug]);
    assert.match(t, /\[Legal entity name\]/);
    assert.match(t, /\[Grievance officer name and contact\]/);
  }
  assert.equal(PLACEHOLDERS.length, 6);
});
test('return policy rules', () => {
  const t = text(policyPages['return-policy']);
  assert.match(t, /Cash on Delivery/);
  assert.match(t, /bank account/);
  assert.ok(t.includes('The exact window for each product (for example, a 7-day return or exchange, or no returns) is shown on its product page.'));
  assert.match(text(policyPages.about), /we book delivery for every order/);
});
