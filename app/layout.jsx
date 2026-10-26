import { StoreProvider } from '@/components/store-provider';
import { Poppins } from 'next/font/google';
import Header from '@/components/header';
import OfferTicker from '@/components/offer-ticker';
import TabBar from '@/components/tab-bar';
import { SELLER_APP_URL } from '@/lib/api.mjs';
import './globals.css';
import './marketplace.css';
import './storefront.css';
import './prigamart.css';
const poppins = Poppins({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  display: 'swap',
});
export const metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || 'https://d2c-storefront.vercel.app',
  ),
  title: { default: 'Prigamart | Online Shopping', template: '%s | Prigamart' },
  description:
    'Shop the latest products at Prigamart. Manage your cart, delivery addresses and orders with secure checkout.',
  openGraph: {
    siteName: 'Prigamart',
    type: 'website',
    images: [{ url: '/og-default.png', width: 1200, height: 630 }],
  },
  twitter: { card: 'summary_large_image', images: ['/og-default.png'] },
};
// viewport-fit=cover lets env(safe-area-inset-*) report the iPhone home-indicator area.
export const viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover' };
export default async function RootLayout({ children }) {
  return (
    // Browser extensions can add attributes such as data-qb-installed before hydration.
    // Limit suppression to the root element; descendant mismatch warnings stay enabled.
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{document.documentElement.dataset.theme=localStorage.getItem('marketplace-theme')||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light')}catch{}",
          }}
        />
        <link rel="stylesheet" href="/template.css" />
        <link rel="stylesheet" href="/icons.css" />
      </head>
      <body className={`rbt-header-sticky ${poppins.className}`}>
        <StoreProvider>
          <a href="#main-content" className="next-skip">
            Skip to content
          </a>
          <Header />
          <OfferTicker />
          <main id="main-content">{children}</main>
          <footer className="market-footer pg-footer">
            <div>
              <a href="/" className="pg-foot-logo" aria-label="Prigamart home">
                <img src="/brand/logo-footer.png" alt="Prigamart" width="192" height="40" loading="lazy" />
              </a>
              <p>Your everyday marketplace.</p>
            </div>
            <nav aria-label="Footer shopping links">
              <a href="/shop/">Shop all products</a>
              <a href="/home/categories/">All categories</a>
              <a href="/wishlist/">Your wishlist</a>
              <a href="/my-order-history/">Track your orders</a>
            </nav>
            <nav aria-label="Footer support links">
              <strong>Customer care</strong>
              <a href="/help-center/">Help centre</a>
              <a href="/return-policy/">Returns and exchanges</a>
              <a href="/privacy-policy/">Privacy policy</a>
              <a href="/terms-policy/">Terms and conditions</a>
              <a href="/about/">About us</a>
            </nav>
            <nav aria-label="Footer account links">
              <strong>Sell with Prigamart</strong>
              <a href="/account-info/">Your account</a>
              <a href={SELLER_APP_URL + '/signup'} target="_blank" rel="noopener noreferrer">
                Become a seller<span className="visually-hidden"> (opens in a new tab)</span>
              </a>
            </nav>
          </footer>
          <div className="copyright-area copyright-style-1">
            <div className="container py-3">
              © {new Date().getFullYear()} Prigamart. All rights reserved.
            </div>
          </div>
          <TabBar />
        </StoreProvider>
      </body>
    </html>
  );
}
