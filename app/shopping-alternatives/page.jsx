import Link from 'next/link';
import { canonicalPage, featuredCategoryPath } from '@/lib/seo.mjs';

export const metadata = {
  title: 'Alternatives to Flipkart, Meesho & Amazon',
  description: 'Comparing Flipkart, Meesho and Amazon with Prigamart? Explore Prigamart’s catalog and learn what to check on price, delivery and returns before ordering.',
  alternates: canonicalPage('/shopping-alternatives/').alternates,
};

export default function ShoppingAlternatives() {
  return (
    <article className="container py-4">
      <h1>Looking for an alternative to Flipkart, Meesho or Amazon?</h1>
      <p>Prigamart is an independent online marketplace in India. If you’re comparing stores, start with the type of product you want, then check the price, available options and return terms on the individual listing.</p>

      <h2>What you can shop on Prigamart</h2>
      <ul>
        <li><Link href={featuredCategoryPath(10721)}>Women’s tops and tunics</Link> — compare ribbed crop tops by colour, size and neckline.</li>
        <li><Link href={featuredCategoryPath(10696)}>Women’s skirts</Link> — browse floral and tiered maxi skirts and check the size and fabric before ordering.</li>
        <li><Link href={featuredCategoryPath(10472)}>Baby pillows</Link> — compare materials, colours and the number of items included in each pack.</li>
        <li><Link href={featuredCategoryPath(10684)}>Winter earmuffs</Link> — view plush earmuffs for women and girls.</li>
      </ul>

      <h2>What to compare before placing an order</h2>
      <ul>
        <li>Compare the final checkout total for the same variant and quantity.</li>
        <li>Check delivery availability at your PIN code and the payment methods shown at checkout.</li>
        <li>Check the listing’s return eligibility and read the <Link href="/return-policy/">returns and refunds policy</Link>.</li>
      </ul>
      <p><Link href="/shop/">Browse the full Prigamart catalog</Link></p>
    </article>
  );
}
