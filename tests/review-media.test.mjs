import test from 'node:test';
import assert from 'node:assert/strict';
import { fileError, reviewBody, reviewMedia } from '../lib/review-media.mjs';

const fields = { product_id: 8, rating: 4, comment: 'Great fit' };
const file = new File(['sample'], 'top.png', { type: 'image/png' });
test('plain reviews retain the JSON contract', () => {
  assert.deepEqual(reviewBody(fields), fields);
});
test('photo uses the writable field and keeps review metadata', () => {
  const body = reviewBody(fields, file, { image: { read_only: true }, photo: {} });
  assert.equal(body.get('photo').name, 'top.png');
  assert.equal(body.get('rating'), '4');
  assert.equal(body.get('product_id'), '8');
  assert.equal(body.get('comment'), 'Great fit');
  assert.throws(() => reviewBody(fields, file, { rating: {} }));
});
test('video uses multipart and detects returned video', () => {
  const video = new File(['sample'], 'test.mp4', { type: 'video/mp4' });
  assert.equal(reviewBody(fields, video).get('video').type, 'video/mp4');
  assert.equal(reviewMedia({ review: { video_url: '/clip.mp4' } }).video, true);
  assert.equal(reviewMedia({ image: '/top.jpg' }).video, false);
  assert.equal(reviewMedia({ rating: 4 }), null);
});
test('reject empty, oversized or unsupported files', () => {
  assert.equal(fileError(file), '');
  assert.ok(fileError({ type: 'image/png', size: 0 }));
  assert.ok(fileError({ type: 'image/png', size: 6 * 1024 * 1024 }));
  assert.ok(fileError({ type: 'video/mp4', size: 21 * 1024 * 1024 }));
  assert.ok(fileError({ type: 'text/plain', size: 5 }));
});
