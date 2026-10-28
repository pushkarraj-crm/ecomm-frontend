const KEY = 'marketplace_guest_cart';
const store = (s) => s ?? globalThis.localStorage;

export function readGuestCart(storage) {
  try {
    const items = JSON.parse(store(storage).getItem(KEY) || '[]');
    return Array.isArray(items) ? items : [];
  } catch {
    return [];
  }
}

function write(items, storage) {
  try {
    store(storage).setItem(KEY, JSON.stringify(items));
  } catch {}
  return items;
}

const cap = (q, stock) => Math.min(Math.max(1, Math.floor(Number(q)) || 1), Number(stock));

export function addGuestItem(item, storage) {
  const items = readGuestCart(storage);
  if (!(Number(item.stock) > 0)) return items;
  const at = items.findIndex((i) => String(i.variant_id) === String(item.variant_id));
  if (at >= 0)
    items[at] = { ...items[at], ...item, quantity: cap(Number(items[at].quantity) + Number(item.quantity), item.stock) };
  else items.push({ ...item, quantity: cap(item.quantity, item.stock) });
  return write(items, storage);
}

export function setGuestQuantity(variantId, quantity, storage) {
  return write(
    readGuestCart(storage).map((i) =>
      String(i.variant_id) === String(variantId) && Number(i.stock) > 0
        ? { ...i, quantity: cap(quantity, i.stock) }
        : i,
    ),
    storage,
  );
}

export function removeGuestItem(variantId, storage) {
  return write(
    readGuestCart(storage).filter((i) => String(i.variant_id) !== String(variantId)),
    storage,
  );
}

// Permanent 4xx lines are dropped; 401/403 stop the merge; network/5xx/408/429 keep the line for next time.
const DROP = [400, 404, 409, 410, 422];
export async function mergeGuestCart(post, storage) {
  let moved = 0;
  const failed = [],
    dropped = [];
  const items = readGuestCart(storage);
  for (let n = 0; n < items.length; n++) {
    const i = items[n];
    try {
      await post({ variant_id: i.variant_id, quantity: Math.min(Number(i.quantity), Number(i.stock) || Infinity) });
      removeGuestItem(i.variant_id, storage);
      moved++;
    } catch (e) {
      if (DROP.includes(e?.status)) {
        removeGuestItem(i.variant_id, storage);
        dropped.push(e?.message ? { ...i, reason: e.message } : i);
      } else failed.push(i);
      if (e?.status === 401 || e?.status === 403) {
        failed.push(...items.slice(n + 1));
        break;
      }
    }
  }
  return { moved, failed, dropped };
}

const qtyOf = (items, variantId) =>
  Number(items.find((i) => String(i.variant_id) === String(variantId))?.quantity) || 0;

// Null when the add changed the cart; otherwise why nothing was added.
export function guestAddProblem(before, after, variantId, stock) {
  if (qtyOf(after, variantId) > qtyOf(before, variantId)) return null;
  return Number(stock) > 0
    ? `Only ${Number(stock)} in stock — your cart already has the maximum.`
    : 'This item is out of stock.';
}
