import { request } from './api.mjs';

const pending = new Map();

// Share only simultaneous public GETs. Settled results are never cached here,
// so stock/prices refresh normally and private account requests stay separate.
export function publicResource(path) {
  if (!pending.has(path)) {
    const task = request(path, { public: true }).finally(() => pending.delete(path));
    pending.set(path, task);
  }
  return pending.get(path);
}
