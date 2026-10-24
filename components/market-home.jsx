'use client';
import { useEffect, useRef, useState } from 'react';
import { categoryUrl } from '@/lib/categories.mjs';
import Link from 'next/link';
import { itemsOf, lowestPrice } from '@/lib/api.mjs';
import { discountPercent } from '@/lib/pricing.mjs';
import { offerText } from '@/lib/offers.mjs';
import { secondsToIstMidnight } from '@/lib/deal-timer.mjs';
import { orderedCategories } from '@/lib/categories.mjs';
import { useResource, useStore } from './store-provider';
import { ProductCard } from './catalog';
import { Loading, ErrorState, Empty } from './ui';
import MarketIcon from './market-icon';
import CategoryArt from './category-art';
import HorizontalScroll from './horizontal-scroll';
import HeroSlider from './hero-slider';
import ProductFeed from './product-feed';

// Same price/MRP choice ProductCard uses.
function isDiscounted(product) {
  const price = lowestPrice(product);
  const v = product.variants || [];
  const pv =
    v.find((x) => Number(x.price) === Number(price) && Number(x.stock) > 0) ||
    v.find((x) => Number(x.price) === Number(price));
  return discountPercent(price, Number(pv?.original_price)) > 0;
}

function Countdown() {
  const [left, setLeft] = useState(null);
  useEffect(() => {
    const tick = () => setLeft(secondsToIstMidnight());
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, []);
  const parts = [
    ['Hours', left == null ? null : Math.floor(left / 3600)],
    ['Mins', left == null ? null : Math.floor(left / 60) % 60],
    ['Secs', left == null ? null : left % 60],
  ];
  return (
    <div className="pg-timer" role="timer" aria-label="Time left in today's deals">
      {parts.map(([label, value]) => (
        <div key={label}>
          <b>{value == null ? '--' : String(value).padStart(2, '0')}</b>
          <small>{label}</small>
        </div>
      ))}
    </div>
  );
}

const OFFERS = [
  ['Free delivery', 'On every order, no minimum'],
  ['Cash on Delivery', 'Pay when it arrives'],
  ['Easy returns', 'Check each product’s return eligibility'],
];

export default function MarketHome() {
  const { codEnabled, coupons } = useStore();
  const categories = useResource('/products/categories/', { public: true });
  const products = useResource('/products/?page=1&page_size=24&sort=newest', {
    public: true,
  });
  const catalog = itemsOf(products.data);
  const arrivals = catalog.slice(0, 8);
  const moreProducts = catalog.slice(8);
  const deals = catalog.filter(isDiscounted).slice(0, 8);
  const offerTiles = [
    ...OFFERS.slice(0, 2),
    ...(coupons[0] ? [[offerText(coupons[0]), `Valid till ${new Date(coupons[0].expires_at).toLocaleDateString('en-IN')}`]] : []),
    ...OFFERS.slice(2),
  ].filter(([title]) => codEnabled || title !== 'Cash on Delivery');
  const root = useRef(null);
  useEffect(() => {
    document.documentElement.classList.add('pg-js');
    const els = root.current?.querySelectorAll('.pg-reveal:not(.in)') || [];
    if (typeof IntersectionObserver === 'undefined') {
      els.forEach((el) => el.classList.add('in'));
      return;
    }
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add('in');
            io.unobserve(e.target);
          }
        }),
      { threshold: 0.1 },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [products.loading, categories.loading, deals.length, moreProducts.length]);
  return (
    <div className="storefront-home pg-home" ref={root}>
      <h1 className="visually-hidden">Prigamart — online shopping</h1>
      <HeroSlider />
      <div className="storefront-values storefront-container">
        <span>
          <MarketIcon name="layers" /> Everyday discoveries
        </span>
        <span>
          <MarketIcon name="heart" /> Save your favourites
        </span>
        <span>
          <MarketIcon name="store" /> Independent sellers
        </span>
      </div>
      <section
        className="storefront-section storefront-container pg-reveal"
        aria-labelledby="home-categories-title"
      >
        <div className="storefront-section-heading">
          <h2 id="home-categories-title">Find your kind of favourite</h2>
          <Link href="/home/categories/">
            Explore categories <span aria-hidden="true">→</span>
          </Link>
        </div>
        {categories.loading ? (
          <Loading text="Loading categories…" />
        ) : categories.error ? (
          <ErrorState error={categories.error} retry={categories.reload} />
        ) : (
          <HorizontalScroll
            label="categories"
            autoPlayInterval={2000}
            className="storefront-category-slider"
            trackClassName="storefront-category-track"
          >
            {orderedCategories(itemsOf(categories.data)).map((category, index) => (
              <Link
                className={`storefront-category pg-cat tone-${index % 4}`}
                key={category.id}
                href={categoryUrl(category)}
              >
                <CategoryArt name={category.name} />
                <strong>{category.name}</strong>
                <span>
                  {(category.children || [])
                    .slice(0, 2)
                    .map((child) => child.name)
                    .join(' · ')}
                </span>
              </Link>
            ))}
          </HorizontalScroll>
        )}
      </section>
      {deals.length > 0 && (
        <section
          className="storefront-section storefront-container pg-reveal"
          aria-labelledby="home-deals-title"
        >
          <div className="pg-deal">
            <div className="pg-deal-head">
              <div>
                <h2 id="home-deals-title">Deals of the day</h2>
                <p>Ends at midnight (IST)</p>
              </div>
              <Countdown />
            </div>
            <div className="pg-deal-row">
              {deals.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </div>
        </section>
      )}
      <section
        className="storefront-section storefront-container pg-reveal"
        aria-label="Offers"
      >
        <div className="pg-offers">
          {offerTiles.map(([title, text]) => (
            <div className="pg-offer" key={title}>
              <strong>{title}</strong>
              <span>{text}</span>
            </div>
          ))}
        </div>
      </section>
      <section
        className="storefront-section storefront-container pg-reveal"
        aria-labelledby="home-arrivals-title"
      >
        <div className="storefront-section-heading">
          <div>
            <p className="storefront-eyebrow">Fresh from our sellers</p>
            <h2 id="home-arrivals-title">Just arrived</h2>
          </div>
          <Link href="/shop/?sort=newest">
            View all products <span aria-hidden="true">→</span>
          </Link>
        </div>
        {products.loading ? (
          <Loading text="Loading products…" />
        ) : products.error ? (
          <ErrorState error={products.error} retry={products.reload} />
        ) : !arrivals.length ? (
          <Empty title="No products available yet" />
        ) : (
          <div className="storefront-product-grid">
            {arrivals.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>
      {moreProducts.length > 0 && (
        <section
          className="storefront-section storefront-container pg-reveal"
          aria-labelledby="home-more-title"
        >
          <div className="storefront-section-heading">
            <h2 id="home-more-title">More to discover</h2>
            <Link href="/shop/">
              Shop all <span aria-hidden="true">→</span>
            </Link>
          </div>
          <div className="storefront-product-grid">
            {moreProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}
      <section className="storefront-section storefront-container">
        <ProductFeed
          params="sort=newest"
          title="Suggested for you"
          exclude={catalog.map((product) => product.id)}
        />
      </section>
      <section
        className="storefront-services storefront-container"
        aria-label="Shopping with Prigamart"
      >
        <article>
          <MarketIcon name="store" />
          <h3>Independent sellers</h3>
          <p>Discover finds from marketplace businesses.</p>
        </article>
        <article>
          <MarketIcon name="returns" />
          <h3>Clear return policies</h3>
          <p>Check each product’s return eligibility.</p>
          <Link href="/return-policy/">Return policy →</Link>
        </article>
        <article>
          <MarketIcon name="bag" />
          <h3>Your orders, together</h3>
          <p>Follow payment and shipment updates.</p>
          <Link href="/my-order-history/">View orders →</Link>
        </article>
        <article>
          <MarketIcon name="user" />
          <h3>Here to help</h3>
          <p>Answers about shopping and your account.</p>
          <Link href="/help-center/">Help centre →</Link>
        </article>
      </section>
    </div>
  );
}
