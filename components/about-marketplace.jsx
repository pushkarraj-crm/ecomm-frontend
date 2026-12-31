import Link from 'next/link';
import { SELLER_APP_URL } from '@/lib/api.mjs';
import styles from './about-marketplace.module.css';

export default function AboutMarketplace() {
  return (
    <div className={styles.page}>
      <header className={styles.hero}>
        <div className={styles.wrap}>
          <h1>About Prigamart</h1>
          <p>
            Prigamart is an online marketplace in India where independent sellers bring
            products from different categories together. Explore fashion, baby products,
            footwear, electronics, beauty and home essentials in one place.
          </p>
          <nav className={styles.actions} aria-label="Explore Prigamart">
            <Link href="/home/categories/">Explore categories</Link>
            <a href={`${SELLER_APP_URL}/signup`}>Become a seller</a>
          </nav>
        </div>
      </header>

      <div className={styles.wrap}>
        <section className={styles.purpose} aria-label="Our purpose">
          <article>
            <h2>Our Mission</h2>
            <p>
              Make everyday online shopping easier by helping customers discover products,
              compare options and order with confidence. Give independent sellers a place
              to showcase their products and reach more customers across India.
            </p>
          </article>
          <article>
            <h2>Our Vision</h2>
            <p>
              Build a marketplace that customers return to for everyday needs and that
              independent sellers can use to grow their businesses. As Prigamart grows,
              we aim to make a wider range of products easier to find and shop.
            </p>
          </article>
        </section>

        <section className={styles.marketplace} aria-labelledby="about-marketplace-title">
          <h2 id="about-marketplace-title">How the marketplace works</h2>
          <div className={styles.columns}>
            <div>
              <h3>For shoppers</h3>
              <p>
                Browse products from different sellers and check the price, available
                options and seller name on each listing. You can track your order through
                your Prigamart account and find help with delivery, payments or returns.
              </p>
              <Link href="/help-center/">Visit the Help Centre →</Link>
            </div>
            <div>
              <h3>For sellers</h3>
              <p>
                Use the Seller Hub to create a catalog, manage product listings and
                handle orders. Keep product details, prices and stock up to date so
                customers know what to expect before they buy.
              </p>
              <a href={SELLER_APP_URL}>Visit Seller Hub →</a>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
