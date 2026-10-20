import { cache, Suspense } from 'react';
import { notFound } from 'next/navigation';
import Catalog from '@/components/catalog';
import { getPublicCategories } from '@/lib/category-server.mjs';
import { categoryBySlug, categoryUrl } from '@/lib/categories.mjs';
export const dynamic = 'force-dynamic';

const loadCategory = cache(async (slug) =>
  categoryBySlug(await getPublicCategories(), slug),
);

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const category = await loadCategory(slug);
  if (!category)
    return { title: 'Category not found', robots: { index: false, follow: false } };
  return {
    title: category.name,
    description: `Shop ${category.name} from independent sellers at Unimart.`,
    alternates: {
      canonical: new URL(
        categoryUrl(category),
        process.env.NEXT_PUBLIC_SITE_URL || 'https://d2c-storefront.vercel.app',
      ).href,
    },
  };
}

export default async function CategoryPage({ params }) {
  const { slug } = await params;
  const category = await loadCategory(slug);
  if (!category) notFound();
  return (
    <Suspense
      fallback={
        <div className="next-state" role="status">
          Loading category…
        </div>
      }
    >
      <Catalog
        category={{ id: category.id, name: category.name, slug: category.slug }}
      />
    </Suspense>
  );
}
