import { API_BASE } from '@/lib/api.mjs';
import { getPublicCategories } from '@/lib/category-server.mjs';
import { categoryUrl } from '@/lib/categories.mjs';
import { productUrl } from '@/lib/product-url.mjs';
import { featuredCategoryPages, featuredCategoryPath, STOREFRONT_URL } from '@/lib/seo.mjs';

export const dynamic = 'force-dynamic';

function categoryPaths(categories) {
  return categories.flatMap((category) => [
    ...(category.slug ? [categoryUrl(category)] : []),
    ...categoryPaths(category.children || []),
  ]);
}

async function products() {
  const out = [];
  let url = `${API_BASE}/products/?page=1&page_size=100`;
  for (let i = 0; i < 50 && url; i++) {
    // a failed page keeps the products collected so far
    try {
      const response = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(15000) });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();
      out.push(...(data.results || []));
      url = data.next;
    } catch (error) {
      console.error('sitemap: product page failed', url, error);
      break;
    }
  }
  return out;
}

export default async function sitemap() {
  const paths = [
    '/', '/shop/', '/home/categories/', '/shopping-alternatives/', '/about/', '/help-center/', '/shipping/', '/return-policy/', '/cancellation-policy/', '/privacy-policy/', '/terms-policy/',
  ];
  try {
    paths.push(...categoryPaths(await getPublicCategories()));
  } catch (error) {
    console.error('sitemap: categories failed', error);
  }
  try {
    const catalog = await products();
    paths.push(...catalog.map(productUrl));
    for (const product of catalog) {
      if (Object.hasOwn(featuredCategoryPages, product.category)) paths.push(featuredCategoryPath(product.category));
    }
  } catch (error) {
    console.error('sitemap: products failed', error);
  }
  return [...new Set(paths)].map((path) => ({ url: new URL(path, STOREFRONT_URL).href }));
}
