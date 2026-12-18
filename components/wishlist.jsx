'use client';
import { useEffect, useState } from 'react';
import { request, lowestPrice } from '@/lib/api.mjs';
import { useStore } from './store-provider';
import { ProductCard } from './catalog';
import { Empty, Loading } from './ui';
export default function Wishlist() {
  const { wishlist, ready } = useStore();
  const [sort, setSort] = useState('saved');
  const [products, setProducts] = useState([]),
    [loading, setLoading] = useState(true),
    [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!ready) return;
    const controller = new AbortController();
    setLoading(true);
    Promise.allSettled(
      wishlist.map((id) =>
        request('/products/' + encodeURIComponent(id) + '/', {
          public: true,
          signal: controller.signal,
        }),
      ),
    ).then((results) => {
      if (controller.signal.aborted) return;
      setProducts(results.filter((r) => r.status === 'fulfilled').map((r) => r.value));
      setFailed(results.some((r) => r.status === 'rejected'));
      setLoading(false);
    });
    return () => controller.abort();
  }, [wishlist, ready]);
  const sorted = sort === 'saved' ? products : [...products].sort((a, b) => {
    const left = lowestPrice(a), right = lowestPrice(b);
    if (left === null || right === null) return Number(left === null) - Number(right === null);
    return sort === 'low' ? left - right : right - left;
  });
  return (
    <section className="pg-customer pg-wishlist">
      <div className="container">
        <div className="pg-page-intro">
          <div><h1>My wishlist</h1><p>{wishlist.length} {wishlist.length === 1 ? 'item' : 'items'} saved in this browser</p></div>
          {products.length > 1 && (
            <select aria-label="Sort wishlist" value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="saved">Saved order</option>
              <option value="low">Price · Low to high</option>
              <option value="high">Price · High to low</option>
            </select>
          )}
        </div>
        {loading ? (
          <Loading />
        ) : !wishlist.length ? (
          <Empty title="Save your favourites"><p>Tap the heart on a product to keep it here.</p></Empty>
        ) : (
          <>
            <div className="storefront-product-grid">
              {sorted.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
            {failed && (
              <p className="pg-unavailable" role="status">
                Some saved products are unavailable. Please try again later.
              </p>
            )}
          </>
        )}
      </div>
    </section>
  );
}
