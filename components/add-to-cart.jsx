'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { productImages, quantityValue, request } from '@/lib/api.mjs';
import { readGuestCart, guestAddProblem } from '@/lib/guest-cart.mjs';
import { productUrl } from '@/lib/product-url.mjs';
import { useStore } from './store-provider';

export const CHECKOUT = '/checkout-delivery-step-one/';

// Shared add-to-cart / buy-now used by the product page and product cards.
export function useAddToCart() {
  const { session, notify, refreshCart, addToGuestCart } = useStore();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  async function addToCart({ product, variant, quantity = 1, image, buyNow = false }) {
    if (busy) return;
    if (!session) {
      try {
        const q = quantityValue(quantity, Number(variant.stock)),
          before = readGuestCart();
        const after = addToGuestCart({
          variant_id: variant.id,
          product_id: product.id,
          quantity: q,
          name: product.name,
          image: image ?? (productImages(product, variant)[0] || productImages(product)[0] || ''),
          variant_label: [variant.size, variant.color].filter(Boolean).join(' / '),
          price: variant.price,
          mrp: variant.original_price,
          seller: product.seller?.store_name || '',
          stock: Number(variant.stock),
        });
        const problem = guestAddProblem(before, after, variant.id, variant.stock);
        if (problem) notify(problem, true);
        else notify('Added to your cart.');
        // buy-now still goes to checkout when the line is already in the cart at the cap
        if (buyNow && (!problem || Number(variant.stock) > 0)) router.push(CHECKOUT);
      } catch (err) {
        notify(err.message, true);
      }
      return;
    }
    if (session.seller) {
      router.push('/signin/?next=' + encodeURIComponent(productUrl(product)));
      return;
    }
    setBusy(true);
    try {
      await request('/customer/cart/add/', {
        method: 'POST',
        body: {
          variant_id: variant.id,
          quantity: quantityValue(quantity, Number(variant.stock)),
        },
      });
      await refreshCart();
      notify('Added to your cart.');
      if (buyNow) router.push(CHECKOUT);
    } catch (e) {
      notify(e.message, true);
    } finally {
      setBusy(false);
    }
  }
  return { addToCart, busy };
}
