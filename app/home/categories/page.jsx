import { Suspense } from 'react';
import CategoryDirectory from '@/components/category-directory';
import { canonicalPage } from '@/lib/seo.mjs';
export const metadata = {
  title: 'All Categories',
  alternates: canonicalPage('/home/categories/').alternates,
  description:
    'Browse fashion, beauty, home, bags, footwear, sports and more at Prigamart.',
};
export default function CategoriesPage() {
  return (
    <Suspense
      fallback={
        <div className="next-state" role="status">
          Loading categories…
        </div>
      }
    >
      <CategoryDirectory />
    </Suspense>
  );
}
