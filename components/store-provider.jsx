'use client';
import { clearViews } from '@/lib/recent-views.mjs';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { readSession, request } from '@/lib/api.mjs';
import { publicResource } from '@/lib/public-resource.mjs';
import {
  addGuestItem,
  mergeGuestCart,
  readGuestCart,
  setGuestQuantity,
  removeGuestItem,
} from '@/lib/guest-cart.mjs';
const Store = createContext(null);
export function StoreProvider({ children }) {
  const [session, setSession] = useState(null),
    [ready, setReady] = useState(false),
    [cart, setCart] = useState(null),
    [toast, setToast] = useState(null),
    [wishlist, setWishlist] = useState([]),
    [guestCart, setGuestCart] = useState([]),
    [codEnabled, setCodEnabled] = useState(false),
    [coupons, setCoupons] = useState([]);
  const merging = useRef(false);
  useEffect(() => {
    let previous;
    const update = () => {
      const current = readSession();
      if (previous && previous.email !== current?.email) clearViews();
      previous = current;
      setSession(current);
      setReady(true);
    };
    update();
    try {
      const saved = JSON.parse(localStorage.getItem('marketplace_wishlist') || '[]');
      if (Array.isArray(saved)) setWishlist(saved.map(String));
    } catch {}
    window.addEventListener('marketplace-session', update);
    window.addEventListener('storage', update);
    return () => {
      window.removeEventListener('marketplace-session', update);
      window.removeEventListener('storage', update);
    };
  }, []);
  // COD claims in the UI follow the same public flag checkout uses; stay false on error
  useEffect(() => {
    request('/orders/payu/config/', { public: true })
      .then((config) => setCodEnabled(config?.cod_enabled === true))
      .catch(() => {});
  }, []);
  useEffect(() => {
    request('/orders/coupons/public/', { public: true })
      .then((rows) => setCoupons(Array.isArray(rows) ? rows : []))
      .catch(() => {});
  }, []);
  const notify = useCallback(
    (message, error = false) => setToast({ message, error }),
    [],
  );
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 6000);
    return () => clearTimeout(timer);
  }, [toast]);
  const refreshCart = useCallback(async () => {
    if (!session || session.seller) {
      setCart(null);
      return;
    }
    const next = await request('/cart/');
    setCart(next);
    return next;
  }, [session]);
  useEffect(() => {
    setGuestCart(readGuestCart());
    if (!session || session.seller || merging.current) {
      refreshCart().catch(() => setCart(null));
      return;
    }
    merging.current = true;
    const run = () =>
      mergeGuestCart((body) =>
        request('/customer/cart/add/', { method: 'POST', body }),
      ).then(({ dropped }) => {
        if (dropped.length)
          notify(
            `Couldn't move these items to your cart: ${dropped.map((i) => (i.name || 'an item') + (i.reason ? ` (${i.reason})` : '')).join(', ')}.`,
            true,
          );
      });
    // lock stops two tabs merging at once; mergeGuestCart re-reads storage inside it
    (navigator.locks
      ? navigator.locks.request('prigamart-guest-cart-merge', run)
      : run()
    )
      .catch(() => {})
      .then(() => refreshCart())
      .catch(() => setCart(null))
      .finally(() => {
        merging.current = false;
        setGuestCart(readGuestCart());
      });
  }, [refreshCart, session, notify]);
  const addToGuestCart = useCallback((item) => {
    const next = addGuestItem(item);
    setGuestCart(next);
    return next;
  }, []);
  const updateGuestCart = useCallback(
    (id, quantity) =>
      setGuestCart(quantity > 0 ? setGuestQuantity(id, quantity) : removeGuestItem(id)),
    [],
  );
  const cartCount = (session && !session.seller ? cart?.items || [] : guestCart).reduce(
    (n, i) => n + Number(i.quantity),
    0,
  );
  function toggleWish(id) {
    setWishlist((current) => {
      const key = String(id);
      const next = current.includes(key)
        ? current.filter((x) => x !== key)
        : [...current, key];
      localStorage.setItem('marketplace_wishlist', JSON.stringify(next));
      return next;
    });
  }
  return (
    <Store.Provider
      value={{
        session,
        ready,
        cart,
        refreshCart,
        notify,
        wishlist,
        toggleWish,
        guestCart,
        addToGuestCart,
        updateGuestCart,
        cartCount,
        codEnabled,
        coupons,
      }}
    >
      {children}
      {toast && (
        <div
          className={`next-toast ${toast.error ? 'error' : ''}`}
          role={toast.error ? 'alert' : 'status'}
        >
          {toast.message}
          <button onClick={() => setToast(null)} aria-label="Dismiss message">
            ×
          </button>
        </div>
      )}
    </Store.Provider>
  );
}
export const useStore = () => useContext(Store);
export function useResource(path, options = {}) {
  const [data, setData] = useState(null),
    [error, setError] = useState(null),
    [loading, setLoading] = useState(true),
    [revision, setRevision] = useState(0);
  const isPublic = Boolean(options.public),
    enabled = options.enabled !== false;
  useEffect(() => {
    if (!enabled || !path) {
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    setData(null);
    const resource = isPublic
      ? publicResource(path)
      : request(path, { signal: controller.signal });
    resource
      .then((result) => {
        if (!controller.signal.aborted) setData(result);
      })
      .catch((e) => {
        if (!controller.signal.aborted) setError(e);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [path, isPublic, enabled, revision]);
  const reload = useCallback(() => setRevision((n) => n + 1), []);
  return { data, error, loading, reload };
}
