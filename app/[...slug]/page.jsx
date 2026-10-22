import { notFound, redirect, permanentRedirect } from 'next/navigation';
import { getTemplate, routes } from '@/lib/templates.mjs';
import PageContent from '@/components/page-content';
import { getPublicCategories } from '@/lib/category-server.mjs';
import { catalogLocation, selectedCategoryIds } from '@/lib/categories.mjs';
import { SELLER_APP_URL } from '@/lib/api.mjs';
import { sellerRedirects } from '@/lib/site-pages.mjs';
export const dynamicParams = true;
export async function generateStaticParams() {
  return (await routes())
    .filter((row) => row.slug)
    .map((row) => ({ slug: row.slug.split('/') }));
}
export async function generateMetadata({ params }) {
  const { slug } = await params;
  const page = await getTemplate(slug.join('/'));
  return {
    title: page?.title || 'Page not found',
    ...(/account|checkout|signin|signup|seller|wishlist|my-|notifications/.test(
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
