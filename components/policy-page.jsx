import { PLACEHOLDERS, policyPages } from '@/lib/policies.mjs';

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
  return (
    <article className="pg-policy">
      <h1>{page.title}</h1>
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
