import dynamic from 'next/dynamic';
import { Suspense } from 'react';
import Template from './template';
import TemplateInteractions from './template-interactions';
import { HomeProducts } from './home-products';
import PolicyPage from './policy-page';
import AboutMarketplace from './about-marketplace';
import { policyPages } from '@/lib/policies.mjs';
const Catalog = dynamic(() => import('./catalog'));
const Product = dynamic(() => import('./product'));
const Cart = dynamic(() => import('./cart'));
const Account = dynamic(() => import('./account-area'));
const Orders = dynamic(() => import('./orders'));
const Wishlist = dynamic(() => import('./wishlist'));
const Checkout = dynamic(() => import('./checkout'));
const ThankYou = dynamic(() => import('./checkout').then((m) => m.ThankYou));
const Auth = dynamic(() => import('./auth'));
const HelpCentre = dynamic(() => import('./help-centre'));
const Categories = dynamic(() => import('./catalog').then((m) => m.Categories));
export default function PageContent({ page }) {
  if (page.slug === 'about') return <AboutMarketplace />;
  if (page.slug === 'help-center')
    return (
      <Suspense fallback={<div className="next-state">Loading help…</div>}>
        <HelpCentre />
      </Suspense>
    );
  if (page.slug in policyPages) return <PolicyPage slug={page.slug} />;
  let content;
  switch (page.kind) {
    case 'home':
      content = (
        <HomeProducts>
          <TemplateInteractions>
            <Template nodes={page.nodes} />
          </TemplateInteractions>
        </HomeProducts>
      );
      break;
    case 'catalog':
      content = <Catalog />;
      break;
    case 'product':
      content = <Product productId={page.productId} />;
      break;
    case 'cart':
      content = <Cart />;
      break;
    case 'account':
      content = <Account section="" />;
      break;
    case 'orders':
      content = <Orders />;
      break;
    case 'wishlist':
      content = <Wishlist />;
      break;
    case 'checkout':
      content = <Checkout />;
      break;
    case 'thankyou':
      content = <ThankYou />;
      break;
    case 'auth':
      content = <Auth mode={page.mode} />;
      break;
    case 'reset':
      content = <Auth mode="reset" />;
      break;
    case 'categories':
      content = <Categories />;
      break;
    default:
      content = (
        <TemplateInteractions>
          <link rel="stylesheet" href="/full-template.css" />
          <Template nodes={page.nodes} />
        </TemplateInteractions>
      );
  }
  return (
    <Suspense
      fallback={
        <div className="next-state" role="status">
          Loading…
        </div>
      }
    >
      {content}
    </Suspense>
  );
}
