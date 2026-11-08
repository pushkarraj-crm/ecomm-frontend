import { notFound } from 'next/navigation';
import AccountArea from '@/components/account-area';
import { ACCOUNT_SECTIONS, accountSection, sectionLabel } from '@/lib/account-sections.mjs';

export const dynamicParams = false;
export function generateStaticParams() {
  return [{ section: [] }, ...ACCOUNT_SECTIONS.map((slug) => ({ section: [slug] }))];
}
export async function generateMetadata({ params }) {
  const { section } = await params;
  const slug = accountSection(section);
  return {
    title: slug ? sectionLabel(slug) : 'My account',
    robots: { index: false, follow: false },
  };
}
export default async function AccountPage({ params }) {
  const { section } = await params;
  const slug = accountSection(section);
  if (slug === null) notFound();
  return <AccountArea section={slug} />;
}
