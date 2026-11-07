'use client';
import { useEffect, useRef, useState } from 'react';
import { categoryUrl } from '@/lib/categories.mjs';
import Link from 'next/link';
import { catalogQuery, itemsOf, productImages, request } from '@/lib/api.mjs';
import { offerText } from '@/lib/offers.mjs';
import { secondsToIstMidnight } from '@/lib/deal-timer.mjs';
import { heroProducts, isDiscounted, recentProducts, rotationSlot, seededOrder } from '@/lib/home-rows.mjs';
import { categoryPhotos, orderedCategories } from '@/lib/categories.mjs';
import { useResource, useStore } from './store-provider';
import { ProductCard } from './catalog';
import { Loading, ErrorState } from './ui';
import MarketIcon from './market-icon';
import CategoryArt from './category-art';
import HorizontalScroll from './horizontal-scroll';
import HeroSlider from './hero-slider';
import OfferTicker from './offer-ticker';
import ProductFeed from './product-feed';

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

// A titled horizontal slider of product cards (same component as the deals row).
function ProductRow({ id, title, href, products }) {
  if (!products.length) return null;
  return (
    <section className="storefront-section storefront-container pg-reveal" aria-labelledby={id}>
      <div className="storefront-section-heading">
        <h2 id={id}>{title}</h2>
        {href && (
          <Link href={href}>
            View all <span aria-hidden="true">→</span>
          </Link>
        )}
      </div>
      <HorizontalScroll label={title} stepByItem className="pg-row-scroll" trackClassName="pg-row-track">
        {products.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </HorizontalScroll>
    </section>
  );
}

const FEATURED_ROWS = 2;
const FEATURED_MIN_PRODUCTS = 4;
const FEATURED_MAX_FETCHES = 8;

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
  const popularResource = useResource(
    '/products/?' + catalogQuery({ sort: 'popular', pageSize: 15 }),
    { public: true },
  );
  const catalog = itemsOf(products.data);
  const popular = itemsOf(popularResource.data);
  // "now" only after mount, so server and first client render agree
  const [now, setNow] = useState(null);
  useEffect(() => setNow(Date.now()), []);
  const arrivals = now == null ? [] : recentProducts(catalog, now);
  const deals = catalog.filter(isDiscounted).slice(0, 8);
  const topCategories = orderedCategories(itemsOf(categories.data));
  const [featured, setFeatured] = useState([]);
  useEffect(() => {
    if (now == null || categories.loading) return;
    const pool = seededOrder(
      topCategories.flatMap((category) => category.children || []),
      rotationSlot(now),
    ).slice(0, FEATURED_MAX_FETCHES);
    let live = true;
    // fetch all candidates at once, then keep the first qualifying ones in seeded order
    Promise.allSettled(
      pool.map((category) =>
        request(`/products/?category=${category.id}&page=1&page_size=15`, {
          public: true,
        }),
      ),
    ).then((results) => {
      if (!live) return;
      setFeatured(
        results
          .map((result, index) => ({
            category: pool[index],
            products: result.status === 'fulfilled' ? itemsOf(result.value) : [],
          }))
          .filter((row) => row.products.length >= FEATURED_MIN_PRODUCTS)
          .slice(0, FEATURED_ROWS),
      );
    });
    return () => {
      live = false;
    };
  }, [now, categories.loading, categories.data]);
  const shownIds = [...deals, ...arrivals, ...popular, ...featured.flatMap((row) => row.products)].map(
    (product) => product.id,
  );
  const known = categoryPhotos(topCategories, catalog);
  const [fetchedPhotos, setFetchedPhotos] = useState({});
  const asked = useRef(new Set());
  useEffect(() => {
    if (products.loading || categories.loading) return;
    // only categories with no own image and no loaded product get one public lookup each
    for (const category of topCategories) {
      if (known[category.id] || asked.current.has(category.id)) continue;
      asked.current.add(category.id);
      request(`/products/?category=${category.id}&page=1&page_size=1`, { public: true })
        .then((data) => {
          const first = itemsOf(data)[0];
          const photo = first ? productImages(first)[0] || '' : '';
          if (photo) setFetchedPhotos((current) => ({ ...current, [category.id]: photo }));
        })
        .catch(() => {});
    }
  }, [products.loading, categories.loading, categories.data, products.data]);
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
  }, [products.loading, categories.loading, deals.length, arrivals.length, popular.length, featured.length]);
  return (
    <div className="storefront-home pg-home" ref={root}>
      <h1 className="visually-hidden">Prigamart — online shopping</h1>
      <HeroSlider collage={heroProducts(catalog, Infinity)} />
      <section
        className="storefront-section storefront-container pg-reveal pg-home-cats"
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
            {topCategories.map((category, index) => {
              const photo = known[category.id] || fetchedPhotos[category.id];
              return (
                <Link
                  className={`storefront-category pg-cat tone-${index % 4}`}
                  key={category.id}
                  href={categoryUrl(category)}
                  title={category.name}
                >
                  <span className="pg-cat-pic">
                    {photo ? (
                      <img src={photo} alt="" width="84" height="84" loading="lazy" decoding="async" />
                    ) : (
                      <CategoryArt name={category.name} />
                    )}
                  </span>
                  <strong>{category.name}</strong>
                </Link>
              );
            })}
          </HorizontalScroll>
        )}
      </section>
      <OfferTicker />
      {(products.loading || products.error) && (
        <section className="storefront-section storefront-container">
          {products.loading ? (
            <Loading text="Loading products…" />
          ) : (
            <ErrorState error={products.error} retry={products.reload} />
          )}
        </section>
      )}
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
            <HorizontalScroll label="deals" stepByItem className="pg-row-scroll" trackClassName="pg-row-track">
              {deals.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </HorizontalScroll>
          </div>
        </section>
      )}
      {arrivals.length > 0 && (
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
          <div className="storefront-product-grid">
            {arrivals.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}
      <ProductRow id="home-popular-title" title="Popular products" products={popular} />
      {featured.map(({ category, products: list }) => (
        <ProductRow
          key={category.id}
          id={`home-featured-${category.id}`}
          title={category.name}
          href={categoryUrl(category)}
          products={list}
        />
      ))}
      <section
        className="storefront-section storefront-container pg-reveal"
        aria-label="Offers"
      >
        <div className="pg-offer-tiles">
          {offerTiles.map(([title, text]) => (
            <div className="pg-offer" key={title}>
              <strong>{title}</strong>
              <span>{text}</span>
            </div>
          ))}
        </div>
      </section>
      <section className="storefront-section storefront-container">
        <ProductFeed title="Suggested for you" exclude={shownIds} />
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
    </div>
  );
}
