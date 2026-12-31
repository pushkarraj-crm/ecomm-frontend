import { STOREFRONT_URL } from '@/lib/seo.mjs';

export default function robots() {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: [
        '/account-info/',
        '/account/',
        '/cart/',
        '/checkout-delivery-step-one/',
        '/checkout-thankyou/',
        '/wishlist/',
        '/my-order-history/',
        '/signin/',
        '/signup/',
        '/reset-password/',
      ],
    },
    sitemap: `${STOREFRONT_URL}/sitemap.xml`,
  };
}
