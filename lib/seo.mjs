export const DEFAULT_OG_IMAGE = '/og-default.png';
export const STOREFRONT_URL = 'https://www.prigamart.com';

export function canonicalPage(path) {
  const url = new URL(path, STOREFRONT_URL).href;
  return { alternates: { canonical: url }, openGraph: { url } };
}

const page = (title, description) => ({ title, description });
// These seller catalog categories have active Prigamart listings.
export const featuredCategoryPages = {
  10472: page('Baby Pillows Online', 'Browse mustard seed (rai) baby pillows, U-shaped pillows and combo packs on Prigamart. Compare materials, colours and pack sizes.'),
  10721: page('Women’s Tops & Tunics Online', 'Shop women’s ribbed crop tops and sleeveless cotton-blend tops on Prigamart. Compare colours and sizes.'),
  10696: page('Women’s Skirts Online', 'Shop women’s maxi skirts, black tiered skirts and white floral skirts on Prigamart. Compare fabrics, lengths and sizes.'),
  10684: page('Winter Earmuffs for Women & Girls', 'Browse soft plush bunny earmuffs for women and girls on Prigamart. Check colours and product details.'),
  9536: page('Ayurvedic Herbs & Tablets Online', 'Browse Ayurvedic capsules and supplements on Prigamart. Check the product label, pack size and price before ordering.'),
};

export function featuredCategoryPath(id) {
  return `/shop/?category_ids=${id}`;
}

export function featuredCategoryId(query) {
  const keys = Object.keys(query || {});
  const id = query?.category_ids;
  return keys.length === 1 && typeof id === 'string' && Object.hasOwn(featuredCategoryPages, id) ? id : null;
}

export const pageTitles = {
  index: page('Prigamart | Online Shopping', 'Shop more. Save more. Products from independent sellers with free delivery.'),
  shop: page('Shop all products', 'Browse all products from independent sellers on Prigamart.'),
  'shop-by-categories': page('All categories', 'Browse every category on Prigamart.'),
  'product-single-default': page('Product', 'Product details on Prigamart.'),
  cart: page('Your cart', 'Review the items in your cart.'),
  'checkout-delivery-step-one': page('Checkout', 'Choose your delivery address and pay securely.'),
  'checkout-thankyou': page('Order placed', 'Thank you for your order.'),
  signin: page('Sign in', 'Sign in to your Prigamart account.'),
  signup: page('Create account', 'Create your Prigamart account.'),
  'reset-password': page('Reset password', 'Reset your Prigamart password.'),
  'account-info': page('Your account', 'Manage your Prigamart account and addresses.'),
  'my-order-history': page('Your orders', 'Track and review your orders.'),
  wishlist: page('Your wishlist', 'Products you have saved.'),
  about: page(
    'About Prigamart’s Online Marketplace',
    'Learn about Prigamart, India’s multi-seller online marketplace for fashion, baby products, footwear, electronics, beauty and home essentials.',
  ),
  'return-policy': page('Order Cancellation & Return Policy', 'Check when you can cancel a shipment, request an eligible return, or track a refund on Prigamart.'),
  'privacy-policy': page('Privacy policy', 'What personal data Prigamart collects and how it is used.'),
  'terms-policy': page('Terms and conditions', 'The terms for using Prigamart.'),
  'help-center': page('Help centre', 'Answers about orders, delivery, returns and payments.'),
};

function share(title, description, image, siteUrl) {
  const url = image || new URL(DEFAULT_OG_IMAGE, siteUrl).href;
  return {
    title,
    description,
    openGraph: { title, description, siteName: 'Prigamart', type: 'website', images: [{ url }] },
    twitter: { card: 'summary_large_image', title, description, images: [url] },
  };
}

export function productMeta(product, siteUrl) {
  const price = product.price == null ? NaN : Number(product.price);
  // no "₹0"; keep paise only when present (₹592.50, ₹592)
  const title = price > 0
    ? `${product.name} — ₹${Number.isInteger(price) ? price : price.toFixed(2)}`
    : product.name;
  const description = `Buy ${product.name} on Prigamart. Free delivery from independent sellers.`;
  return share(title, description, product.images?.[0], siteUrl);
}

const categorySearchCopy = {
  'women-wear': page('Women’s Fashion & Clothing Online', 'Browse women’s dresses, tops, tunics, skirts and other clothing categories on Prigamart.'),
  'kids-toys': page('Baby Products, Kids’ Products & Toys', 'Explore baby essentials, baby pillows, kids’ products and toys on Prigamart.'),
  footwear: page('Footwear & Shoes Online', 'Browse shoes, sandals, slippers and other footwear categories for women, men and kids on Prigamart.'),
  'mobiles-accessories': page('Mobiles & Mobile Accessories Online', 'Explore mobile phones, cases, chargers, cables and mobile accessories on Prigamart.'),
  wearables: page('Smartwatches & Wearable Accessories', 'Browse smartwatch and wearable accessories categories on Prigamart.'),
};

export function categoryMeta(category, firstImage, siteUrl) {
  const searchCopy = Object.hasOwn(categorySearchCopy, category.slug) ? categorySearchCopy[category.slug] : null;
  return share(
    searchCopy?.title || category.name,
    searchCopy?.description || `Shop ${category.name} from independent sellers at Prigamart.`,
    firstImage,
    siteUrl,
  );
}

export function productStructuredData(product, url) {
  const price = Number(product.price);
  const inStock = !product.quality_blocked && !product.seller_away_until &&
    product.variants?.some((variant) => Number(variant.stock) > 0);
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.description || undefined,
    image: product.images?.length ? product.images : undefined,
    url,
    ...(Number.isFinite(price) && price > 0 ? { offers: {
      '@type': 'Offer',
      url,
      price,
      priceCurrency: 'INR',
      availability: inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
    } } : {}),
  };
}

export function jsonLd(data) {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}
