import { API_BASE } from '@/lib/api.mjs';
import { getPublicCategories } from '@/lib/category-server.mjs';
import { categoryUrl, storefrontCategories } from '@/lib/categories.mjs';
import { productUrl } from '@/lib/product-url.mjs';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://d2c-storefront.vercel.app';
export const dynamic = 'force-dynamic';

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
    '/', '/shop/', '/home/categories/', '/about/', '/help-center/', '/return-policy/', '/privacy-policy/', '/terms-policy/',
  ];
  try {
    paths.push(...storefrontCategories(await getPublicCategories()).map(categoryUrl));
  } catch (error) {
    console.error('sitemap: categories failed', error);
  }
  try {
    paths.push(...(await products()).map(productUrl));
  } catch (error) {
    console.error('sitemap: products failed', error);
  }
  return paths.map((path) => ({ url: new URL(path, SITE_URL).href }));
}
