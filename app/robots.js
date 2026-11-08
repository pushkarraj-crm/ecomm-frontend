const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://d2c-storefront.vercel.app';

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
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
