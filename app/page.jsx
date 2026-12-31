import { Suspense } from 'react';
import MarketHome from '@/components/market-home';
import { canonicalPage, jsonLd, STOREFRONT_URL } from '@/lib/seo.mjs';

const title = 'Prigamart.com: Online Shopping Site for Fashion, Electronics & Home';
const description = 'Shop fashion, baby essentials, beauty and home products from independent sellers on Prigamart.com. Browse categories and check prices, sizes and delivery options.';
const { alternates, openGraph } = canonicalPage('/');
export const metadata = {
  title: { absolute: title },
  description,
  alternates,
  openGraph: {
    ...openGraph,
    title,
    description,
    siteName: 'Prigamart',
    images: ['/og-default.png'],
  },
  twitter: { card: 'summary_large_image', title, description, images: ['/og-default.png'] },
};

export default function Home() {
  return (
    <Suspense fallback={<div className="next-state">Loading your marketplace…</div>}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd({
        '@context': 'https://schema.org',
        '@type': 'OnlineStore',
        name: 'Prigamart',
        url: STOREFRONT_URL,
        logo: new URL('/brand/logo-footer.png', STOREFRONT_URL).href,
      }) }} />
      <MarketHome />
    </Suspense>
  );
}
