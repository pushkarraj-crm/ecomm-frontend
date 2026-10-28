import test from 'node:test';
import assert from 'node:assert/strict';
import { cardChoice, variantLabel } from '../lib/card-variants.mjs';

const v = (id, stock, size, color) => ({ id, stock, size, color });

test('no in-stock variant means out of stock', () => {
  assert.deepEqual(cardChoice({ variants: [v(1, 0), v(2, '0')] }), { kind: 'none' });
  assert.deepEqual(cardChoice({}), { kind: 'none' });
  assert.deepEqual(cardChoice(null), { kind: 'none' });
});

test('exactly one in-stock variant acts immediately on it', () => {
  const choice = cardChoice({ variants: [v(1, 0, 'S'), v(2, '3', 'M')] });
  assert.equal(choice.kind, 'single');
  assert.equal(choice.variant.id, 2);
});

test('several in-stock variants list every option, sold-out ones disabled', () => {
  const choice = cardChoice({ variants: [v(1, 2, 'S', 'Red'), v(2, 0, 'M', 'Red'), v(3, 1, 'L')] });
  assert.equal(choice.kind, 'choose');
  assert.deepEqual(
    choice.options.map((o) => [o.variant.id, o.label, o.disabled]),
    [
      [1, 'S / Red', false],
      [2, 'M / Red', true],
      [3, 'L', false],
    ],
  );
});

test('variantLabel falls back to Standard', () => {
  assert.equal(variantLabel({}), 'Standard');
  assert.equal(variantLabel({ color: 'Blue' }), 'Blue');
});

test('seller on leave shows the away text instead of buttons', () => {
  assert.deepEqual(cardChoice({ seller_away_until: '2026-11-02T18:30:00Z', variants: [v(1, 3)] }), {
    kind: 'away',
    text: 'Currently unavailable — seller is away until 2 Nov',
  });
});

test('a quality-blocked product shows no buttons', () => {
  assert.deepEqual(cardChoice({ quality_blocked: true, variants: [v(1, 3)] }), {
    kind: 'away',
    text: 'Currently unavailable',
  });
});
