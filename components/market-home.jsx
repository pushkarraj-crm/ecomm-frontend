'use client';
import Link from 'next/link';
import { itemsOf } from '@/lib/api.mjs';
import { orderedCategories } from '@/lib/categories.mjs';
import { useResource } from './store-provider';
import { ProductCard } from './catalog';
import { Loading, ErrorState, Empty } from './ui';
import MarketIcon from './market-icon';
import CategoryArt from './category-art';
import HorizontalScroll from './horizontal-scroll';

export default function MarketHome() {
  const categories = useResource('/products/categories/', { public: true });
  const products = useResource('/products/?page=1&page_size=24&sort=newest', {
    public: true,
  });
  const catalog = itemsOf(products.data);
  const arrivals = catalog.slice(0, 8);
  const moreProducts = catalog.slice(8);
  return (
    <div className="storefront-home">
      <section className="storefront-hero storefront-container">
        <div className="storefront-hero-copy">
          <p className="storefront-eyebrow">A little discovery. A lot to love.</p>
          <h1>
            Everyday finds.
            <br />
            Extraordinary value.
          </h1>
          <p>
            Style for you. Essentials for your home.
            <br />
            Something new for every day.
          </p>
          <Link href="/shop/" className="storefront-primary-link">
            Shop now <span aria-hidden="true">→</span>
          </Link>
        </div>
        <img
          className="storefront-hero-image"
          src="/images/everyday-finds-hero.webp"
          alt="Clothing, a woven bag, headphones and home essentials arranged on lavender platforms"
          width="1536"
          height="1024"
          fetchPriority="high"
        />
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
      <section
        className="storefront-section storefront-container"
        aria-labelledby="home-categories-title"
      >
        <div className="storefront-section-heading">
          <h2 id="home-categories-title">Find your kind of favourite</h2>
          <Link href="/home/categories">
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
            className="storefront-category-slider"
            trackClassName="storefront-category-track"
          >
            {orderedCategories(itemsOf(categories.data)).map((category, index) => (
              <Link
                className={`storefront-category tone-${index % 4}`}
                key={category.id}
                href={`/shop/?category=${category.id}`}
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
      <section
        className="storefront-section storefront-container"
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
          className="storefront-section storefront-container"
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
      <section
        className="storefront-services storefront-container"
        aria-label="Shopping with Unimart"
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
