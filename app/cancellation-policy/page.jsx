import PolicyPage from '@/components/policy-page';
import { policyPages } from '@/lib/policies.mjs';
import { canonicalPage } from '@/lib/seo.mjs';

const { title, description } = policyPages['cancellation-policy'];

export const metadata = {
  title,
  description,
  alternates: canonicalPage('/cancellation-policy/').alternates,
};

export default function CancellationPolicy() {
  return <PolicyPage slug="cancellation-policy" />;
}
