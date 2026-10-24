import test from 'node:test';
import assert from 'node:assert/strict';
import { secondsToIstMidnight } from '../lib/deal-timer.mjs';
test('counts down to the next IST midnight', () => {
  // 18:30 UTC == 00:00 IST -> a full day left
  assert.equal(secondsToIstMidnight(Date.UTC(2026, 9, 24, 18, 30, 0)), 86400);
  assert.equal(secondsToIstMidnight(Date.UTC(2026, 9, 24, 18, 29, 59)), 1);
  assert.equal(secondsToIstMidnight(Date.UTC(2026, 9, 24, 6, 30, 0)), 12 * 3600);
});
