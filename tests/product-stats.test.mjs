import test from 'node:test';
import assert from 'node:assert/strict';
import { STATS_BATCH, createStatsQueue } from '../lib/product-stats.mjs';

const make = (max) => {
  const sent = [];
  return { sent, q: createStatsQueue((body) => sent.push(JSON.parse(body)), max) };
};

test('batches views and clicks into one beacon and skips empty flushes', () => {
  const { sent, q } = make();
  q.flush();
  q.view(1, '/');
  q.view(2, '/');
  q.click(1);
  q.flush();
  q.flush();
  assert.deepEqual(sent, [{ views: [1, 2], clicks: [1] }]);
});

test('a card counts once per page; a new page counts it again', () => {
  const { sent, q } = make();
  q.view(1, '/');
  q.view(1, '/');
  q.flush();
  q.view(1, '/');
  q.view(1, '/search?q=tee');
  q.view(null, '/search?q=tee');
  q.flush();
  assert.deepEqual(sent, [
    { views: [1], clicks: [] },
    { views: [1], clicks: [] },
  ]);
});

test('sends as soon as the batch reaches the server cap', () => {
  const { sent, q } = make();
  for (let i = 1; i <= STATS_BATCH + 1; i++) q.view(i, '/');
  assert.equal(sent.length, 1);
  assert.equal(sent[0].views.length, STATS_BATCH);
  q.flush();
  assert.deepEqual(sent[1].views, [STATS_BATCH + 1]);
});
