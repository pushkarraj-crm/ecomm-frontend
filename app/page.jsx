import { Suspense } from 'react';
import MarketHome from '@/components/market-home';
import { canonicalPage, jsonLd, STOREFRONT_URL } from '@/lib/seo.mjs';

const title = 'Prigamart.com: Online Shopping Site for Fashion, Electronics & Home';
const description = 'Prigamart.com is an online multi-seller marketplace in India. Explore fashion, baby products, footwear, electronics, beauty and home essentials.';
const { alternates, openGraph } = canonicalPage('/');
export const metadata = {
  title: { absolute: title },
  description,
  keywords: [
    'online shopping India',
    'baby products online',
    'baby essentials',
    'baby pillows online',
    'girls fashion online',
    'girls clothing',
    'women’s fashion online',
    'women’s clothing online',
    'women’s dresses online',
    'women’s tops and tunics',
    'women’s skirts online',
    'footwear online',
    'shoes online',
    'women’s sandals',
    'mobiles online',
    'mobile accessories online',
    'smartwatches online',
    'wearable accessories',
    'beauty products online',
    'home and kitchen products',
  ],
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
