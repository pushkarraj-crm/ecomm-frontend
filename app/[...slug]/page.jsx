import { notFound, redirect, permanentRedirect } from 'next/navigation';
import { cache } from 'react';
import { getTemplate, routes } from '@/lib/templates.mjs';
import PageContent from '@/components/page-content';
import { getPublicCategories } from '@/lib/category-server.mjs';
import { catalogLocation, selectedCategoryIds } from '@/lib/categories.mjs';
import { SELLER_APP_URL } from '@/lib/api.mjs';
import { sellerRedirects } from '@/lib/site-pages.mjs';
import { API_BASE, productImages } from '@/lib/api.mjs';
import { canonicalPage, featuredCategoryId, featuredCategoryPages, featuredCategoryPath, jsonLd, pageTitles, productMeta, productStructuredData, STOREFRONT_URL } from '@/lib/seo.mjs';
import { productUrl } from '@/lib/product-url.mjs';

const loadProduct = cache(async (id) => {
  try {
    const response = await fetch(`${API_BASE}/products/${id}/`, {
      next: { revalidate: 300 },
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) return null;
    const product = await response.json();
    return { ...product, images: productImages(product) };
  } catch {
    return null;
  }
});
export const dynamicParams = true;
export async function generateStaticParams() {
  return (await routes())
    .filter((row) => row.slug)
    .map((row) => ({ slug: row.slug.split('/') }));
}
export async function generateMetadata({ params, searchParams }) {
  const { slug } = await params;
  const path = slug.join('/');
  const page = await getTemplate(path);
  const known = pageTitles[page?.slug || 'index'];
  const product = page?.kind === 'product' && page.productId
    ? await loadProduct(page.productId)
    : null;
  const privatePage = /^(account|checkout|signin|signup|seller|wishlist|my-|notifications|cart|reset-password)/.test(page?.slug || path);
  const shopQuery = path === 'shop' ? await searchParams : null;
  const featuredId = featuredCategoryId(shopQuery);
  const meta = product ? productMeta(product, STOREFRONT_URL)
    : featuredCategoryPages[featuredId] || known || { title: 'Page not found' };
  const filteredShop = ['seller', 'search', 'category', 'category_ids', 'min_price', 'max_price',
    'size', 'color', 'in_stock', 'min_rating', 'sort', 'page'].some((key) => shopQuery?.[key]);
  if (!page || privatePage || (filteredShop && !featuredId) || (page.kind === 'product' && !product)) {
    return { ...meta, robots: { index: false, follow: !privatePage } };
  }
  const canonical = canonicalPage(product ? productUrl(product)
    : featuredId ? featuredCategoryPath(featuredId) : `/${path}/`);
  return {
    ...meta,
    ...canonical,
    openGraph: {
      title: meta.title, description: meta.description, siteName: 'Prigamart',
      images: ['/og-default.png'], ...meta.openGraph, ...canonical.openGraph,
    },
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
  const product = page.productId ? await loadProduct(page.productId) : null;
  return <>
    {product && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(
      productStructuredData(product, new URL(productUrl(product), STOREFRONT_URL).href)
    ) }} />}
    <PageContent page={page} />
  </>;
}
