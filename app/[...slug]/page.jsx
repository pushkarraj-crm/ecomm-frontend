import { notFound, redirect, permanentRedirect } from 'next/navigation';
import { getTemplate, routes } from '@/lib/templates.mjs';
import PageContent from '@/components/page-content';
import { getPublicCategories } from '@/lib/category-server.mjs';
import { catalogLocation, selectedCategoryIds } from '@/lib/categories.mjs';
import { SELLER_APP_URL } from '@/lib/api.mjs';
import { sellerRedirects } from '@/lib/site-pages.mjs';
import { API_BASE, productImages } from '@/lib/api.mjs';
import { pageTitles, productMeta } from '@/lib/seo.mjs';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://d2c-storefront.vercel.app';

async function productMetadata(id) {
  try {
    const response = await fetch(`${API_BASE}/products/${id}/`, {
      next: { revalidate: 300 },
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) return null;
    const product = await response.json();
    return productMeta({ ...product, images: productImages(product) }, SITE_URL);
  } catch {
    return null;
  }
}
export const dynamicParams = true;
export async function generateStaticParams() {
  return (await routes())
    .filter((row) => row.slug)
    .map((row) => ({ slug: row.slug.split('/') }));
}
export async function generateMetadata({ params }) {
  const { slug } = await params;
  const page = await getTemplate(slug.join('/'));
  const known = pageTitles[page?.slug || 'index'];
  const product = page?.kind === 'product' && page.productId
    ? await productMetadata(page.productId)
    : null;
  return {
    ...(product || known || { title: 'Page not found' }),
    ...(/account|checkout|signin|signup|seller|wishlist|my-|notifications|cart|reset-password/.test(
      page?.slug || '',
    )
      ? { robots: { index: false, follow: false } }
      : {}),
  };
}
export default async function Page({ params, searchParams }) {
  const { slug } = await params;
  const path = slug.join('/');
  if (path === 'shop') {
    const filters = await searchParams;
    const query = new URLSearchParams();
    for (const [key, value] of Object.entries(filters || {})) {
      for (const item of Array.isArray(value) ? value : [value])
        query.append(key, item);
    }
    if (selectedCategoryIds(query).length === 1) {
      const destination = catalogLocation(await getPublicCategories(), query);
      if (destination.startsWith('/category/')) permanentRedirect(destination);
    }
  }

  if (path in sellerRedirects) redirect(SELLER_APP_URL + '/' + sellerRedirects[path]);
  const page = await getTemplate(path);
  if (!page) notFound();
  return <PageContent page={page} />;
}
