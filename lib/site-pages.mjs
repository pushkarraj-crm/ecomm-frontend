// Only customer-facing store pages are shipped.
export const rootPages = [
  'index',
  'shop',
  'shop-by-categories',
  'product-single-default',
  'cart',
  'checkout-delivery-step-one',
  'checkout-thankyou',
  'signin',
  'signup',
  'reset-password',
  'account-info',
  'my-order-history',
  'wishlist',
  'about',
  'return-policy',
];
// Seller pages live in the separate seller app; values are paths on that app.
export const sellerRedirects = {
  'seller-signin': 'login',
  'seller-signup': 'signup',
  'seller-dashboard': '',
};
export const informationPages = ['privacy-policy', 'terms-policy', 'help-center'];
export const legacyAliases = {
  'all-products': 'shop',
  'products-even-list-shop': 'shop',
  'brand-list': 'shop',
  'shop-by-brands': 'shop',
  'categories-list': 'shop-by-categories',
  'shop-by-category': 'shop-by-categories',
  'cart-builder': 'cart',
  'my-wishlist': 'wishlist',
  'product-single-electronics': 'product-single-default',
  'product-single-fashion': 'product-single-default',
  'product-single-gallary-side-view-four': 'product-single-default',
  'quick-view': 'product-single-default',
  'checkout-delivery-step-two': 'checkout-delivery-step-one',
  'checkout-payment': 'checkout-delivery-step-one',
  'checkout-shipping': 'checkout-delivery-step-one',
};
