import Link from 'next/link';
import DeliveryCheck from '@/components/delivery-check';
import { canonicalPage } from '@/lib/seo.mjs';
import styles from './shipping.module.css';

export const metadata = {
  title: 'Shipping & Delivery',
  description: 'Check delivery for your PIN code and learn about shipping charges, estimated delivery dates, Cash on Delivery and order tracking on Prigamart.',
  alternates: canonicalPage('/shipping/').alternates,
};

export default function ShippingPage() {
  return (
    <article className={styles.page}>
      <header className={styles.hero}>
        <div>
          <h1>Shipping &amp; Delivery</h1>
          <p>Check delivery at your location, see what’s included in your order total, and find out where to track your parcel.</p>
          <Link href="/my-order-history/">Track an order →</Link>
        </div>
        <section className={styles.check} aria-labelledby="shipping-pin">
          <h2 id="shipping-pin">Check your PIN code</h2>
          <p>Enter your 6-digit PIN code to get a delivery estimate for your area.</p>
          <DeliveryCheck />
        </section>
      </header>

      <div className={styles.layout}>
        <section className={styles.questions} aria-labelledby="shipping-questions">
          <h2 id="shipping-questions">Delivery questions</h2>
          <details open>
            <summary>How much does delivery cost?</summary>
            <p>Delivery is included in the product price on Prigamart. There is no extra Cash on Delivery fee. Review your order total at checkout before placing it.</p>
          </details>
          <details>
            <summary>When will my order arrive?</summary>
            <p>Enter your PIN code on the product page to see the available delivery estimate. Timing can vary with the seller's dispatch location, product availability and your destination. After ordering, check My Orders for the latest shipment status.</p>
          </details>
          <details>
            <summary>Why can’t an item be delivered to my PIN code?</summary>
            <p>Delivery depends on available courier coverage at your address. Check the PIN code on the product page and make sure the delivery address at checkout uses the correct PIN code.</p>
          </details>
          <details>
            <summary>Can I pay when my order arrives?</summary>
            <p>Select Cash on Delivery if it appears among your payment options at checkout. The payment page shows the methods available for your order.</p>
          </details>
          <details>
            <summary>My order says delivered, but I haven’t received it. What should I do?</summary>
            <p>Check the delivery address and whether anyone at the address accepted the parcel. If it’s still missing, open the <Link href="/help-center/">Help Centre</Link> and include your order reference so support can check the delivery.</p>
          </details>
          <details>
            <summary>How do I check if an item can be returned?</summary>
            <p>Check the return or exchange terms on the product page. Eligibility and return windows vary by item. See the <Link href="/return-policy/">Returns and refunds policy</Link> for details.</p>
          </details>
        </section>

        <aside className={styles.support} aria-labelledby="shipping-help">
          <h2 id="shipping-help">Already placed an order?</h2>
          <p>Open My Orders for the latest payment, dispatch and tracking details. Independent sellers pack your items and Prigamart arranges courier pickup.</p>
          <Link href="/my-order-history/">Go to My Orders →</Link>
          <Link href="/help-center/">Get delivery help →</Link>
        </aside>
      </div>
    </article>
  );
}
