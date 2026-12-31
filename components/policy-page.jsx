import { PLACEHOLDERS, policyPages } from '@/lib/policies.mjs';
import Link from 'next/link';

const splitter = new RegExp(
  '(' + PLACEHOLDERS.map((p) => p.replace(/[[\]]/g, String.raw`\$&`)).join('|') + ')',
  'g',
);

// Undecided legal details render as highlighted <mark> so they cannot be missed.
function Text({ children }) {
  return children
    .split(splitter)
    .map((part, i) =>
      PLACEHOLDERS.includes(part) ? <mark key={i}>{part}</mark> : part,
    );
}

export default function PolicyPage({ slug }) {
  const page = policyPages[slug];
  const orderPolicy = ['return-policy', 'cancellation-policy'].includes(slug);
  return (
    <article className={orderPolicy ? 'pg-policy pg-order-policy' : 'pg-policy'}>
      {orderPolicy ? (
        <header className="pg-order-policy-intro">
          <h1>{page.title}</h1>
          <p>{page.description}</p>
          <nav aria-label="Order help">
            <Link href="/my-order-history/">My Orders</Link>
            <Link href="/help-center/">Help Centre</Link>
            {slug === 'return-policy'
              ? <Link href="/cancellation-policy/">Cancellation policy</Link>
              : <Link href="/return-policy/">Returns and refunds</Link>}
          </nav>
        </header>
      ) : <h1>{page.title}</h1>}
      {page.sections.map((s) => (
        <section key={s.heading}>
          <h2>{s.heading}</h2>
          {s.paragraphs.map((p) => (
            <p key={p}>
              <Text>{p}</Text>
            </p>
          ))}
        </section>
      ))}
    </article>
  );
}
