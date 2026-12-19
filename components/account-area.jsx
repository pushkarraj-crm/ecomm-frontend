'use client';
import { ReviewMedia } from './review-media';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useSyncExternalStore } from 'react';
import MobileAccount from './mobile-account';
import { clearSession, itemsOf, request } from '@/lib/api.mjs';
import { ACCOUNT_GROUPS, accountHref, sectionLabel, splitName } from '@/lib/account-sections.mjs';
import { offerText } from '@/lib/offers.mjs';
import { productUrl } from '@/lib/product-url.mjs';
import { Addresses } from './account';
import { ChangeEmail, ChangeMobile, ChangePassword } from './account-security';
import RefundStatus from './refund-status';
import { useResource, useStore } from './store-provider';
import { AuthGate, Button, Empty, ErrorState, Field, Loading, LogoutButton, Pager } from './ui';

function Hello({ name }) {
  return (
    <div className="pg-acct-card pg-acct-hello">
      <span className="pg-acct-avatar" aria-hidden="true">
        {(name || 'P').trim().charAt(0).toUpperCase()}
      </span>
      <span>
        <small>Hello,</small>
        <b>{name || 'Prigamart customer'}</b>
      </span>
    </div>
  );
}

function Menu({ active }) {
  return (
    <nav className="pg-acct-card pg-acct-menu" aria-label="My account">
      {ACCOUNT_GROUPS.map((group) =>
        group.items.length === 1 && group.items[0].href && group.title === group.items[0].label ? (
          <Link key={group.title} className="pg-acct-group pg-acct-link" href={accountHref(group.items[0])}>
            {group.title} <span aria-hidden="true">›</span>
          </Link>
        ) : (
          <div key={group.title}>
            <h2 className="pg-acct-group">{group.title}</h2>
            {group.items.map((item) => (
              <Link
                key={item.label}
                className="pg-acct-item"
                href={accountHref(item)}
                aria-current={item.slug === active ? 'page' : undefined}
              >
                {item.label} <span aria-hidden="true">›</span>
              </Link>
            ))}
          </div>
        ),
      )}
      <LogoutButton className="pg-acct-group pg-acct-logout" />
    </nav>
  );
}

function Row({ title, editing, onEdit, children }) {
  return (
    <section className="pg-acct-sec">
      <h2 className="h5">
        {title}{' '}
        <button type="button" className="pg-acct-edit" onClick={onEdit} aria-expanded={editing}>
          {editing ? 'Cancel' : 'Edit'}
        </button>
      </h2>
      {children}
    </section>
  );
}

function ProfileInfo({ profile }) {
  const { session, notify } = useStore();
  const [editing, setEditing] = useState(''),
    [busy, setBusy] = useState(false);
  const missing = profile.error?.status === 404,
    value = profile.data || {},
    { first, last } = splitName(value.name);
  const toggle = (name) => setEditing((open) => (open === name ? '' : name));
  async function saveName(e) {
    e.preventDefault();
    if (busy) return;
    const data = Object.fromEntries(new FormData(e.currentTarget));
    const body = { name: `${data.first_name} ${data.last_name || ''}`.trim() };
    if (missing) body.mobile_number = data.mobile_number;
    setBusy(true);
    try {
      await request('/customer/profile/', { method: missing ? 'POST' : 'PATCH', body });
      notify('Profile saved.');
      setEditing('');
      profile.reload();
      window.dispatchEvent(new Event('marketplace-profile-updated'));
    } catch (e) {
      notify(e.message, true);
    } finally {
      setBusy(false);
    }
  }
  const nameForm = (
    <form onSubmit={saveName}>
      <div className="pg-acct-pair">
        <Field name="first_name" label="First name" defaultValue={first} autoComplete="given-name" />
        <Field name="last_name" label="Last name" required={false} defaultValue={last} autoComplete="family-name" />
      </div>
      {missing && <Field name="mobile_number" label="Mobile number" type="tel" autoComplete="tel" />}
      <Button type="submit" disabled={busy}>
        {busy ? 'Saving…' : 'Save'}
      </Button>
    </form>
  );
  return (
    <>
      {missing ? (
        <section className="pg-acct-sec">
          <h2 className="h5">Personal information</h2>
          <p>Add your name and mobile number to complete your profile.</p>
          {nameForm}
        </section>
      ) : (
        <Row title="Personal information" editing={editing === 'name'} onEdit={() => toggle('name')}>
          {editing === 'name' ? (
            nameForm
          ) : (
            <div className="pg-acct-pair">
              <p><small>First name</small>{first || '—'}</p>
              <p><small>Last name</small>{last || '—'}</p>
            </div>
          )}
        </Row>
      )}
      <Row title="Email address" editing={editing === 'email'} onEdit={() => toggle('email')}>
        {editing === 'email' ? (
          <ChangeEmail email={session?.email} onChanged={() => setEditing('')} />
        ) : (
          <p><small>Email</small>{session?.email}</p>
        )}
      </Row>
      {!missing && (
        <Row title="Mobile number" editing={editing === 'mobile'} onEdit={() => toggle('mobile')}>
          {editing === 'mobile' ? (
            <ChangeMobile
              mobile={value.mobile_number}
              onChanged={() => {
                setEditing('');
                profile.reload();
              }}
            />
          ) : (
            <p><small>Mobile</small>{value.mobile_number || '—'}</p>
          )}
        </Row>
      )}
      <section className="pg-acct-sec pg-acct-faq">
        <h2 className="h5">FAQs</h2>
        <h3 className="h6">What happens when I change my email address?</h3>
        <p>We send a 6-digit code to the new address. Your email changes only after you enter it, and your old address gets a notice.</p>
        <h3 className="h6">Can I change my mobile number?</h3>
        <p>Yes — enter your current password and the new number. It is used for delivery updates.</p>
        <h3 className="h6">When does my refund reach me?</h3>
        <p>Prepaid orders go back to the original payment method in 5–7 working days after the refund is initiated. COD refunds go to the UPI ID or bank account you add.</p>
      </section>
      <DeleteAccount />
    </>
  );
}

function DeleteAccount() {
  const { notify } = useStore();
  const router = useRouter();
  const [open, setOpen] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    const data = Object.fromEntries(new FormData(e.currentTarget));
    if (data.confirm.trim() !== 'DELETE') return setError('Type DELETE to confirm.');
    setBusy(true);
    setError('');
    try {
      await request('/auth/account/delete/', { method: 'POST', body: data });
      try {
        localStorage.removeItem('marketplace_wishlist');
      } catch {}
      clearSession();
      notify('Your account has been deleted.');
      router.push('/');
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  }
  return (
    <section className="pg-acct-sec pg-acct-danger">
      {!open ? (
        <button type="button" className="pg-acct-delete" onClick={() => setOpen(true)}>
          Delete account
        </button>
      ) : (
        <form onSubmit={submit}>
          <h2 className="h5">Delete account</h2>
          <p>
            This permanently removes your name, email, mobile number, addresses and saved refund details, and signs you
            out everywhere. Order and invoice records are kept as required by law. You can't delete your account while
            an order is on its way or a refund is pending.
          </p>
          <Field id="delete-password" name="current_password" label="Current password" type="password" autoComplete="current-password" />
          <Field id="delete-confirm" name="confirm" label="Type DELETE to confirm" autoComplete="off" />
          {error && <p role="alert">{error}</p>}
          <div className="d-flex gap-2 flex-wrap">
            <Button type="submit" disabled={busy}>
              {busy ? 'Deleting…' : 'Delete my account'}
            </Button>
            <Button type="button" secondary onClick={() => setOpen(false)}>
              Keep my account
            </Button>
          </div>
        </form>
      )}
    </section>
  );
}

// Refund status (all refunds) or refund details (COD refunds needing UPI/bank) from order history.
function Refunds({ codOnly }) {
  const [page, setPage] = useState(1);
  const history = useResource(`/orders/customer/history/?page=${page}&page_size=24`);
  if (history.loading) return <Loading />;
  if (history.error) return <ErrorState error={history.error} retry={history.reload} />;
  const rows = itemsOf(history.data).flatMap((order) =>
    (order.seller_orders || [])
      .filter((part) => part.refund_status && (!codOnly || part.refund_status.cod))
      .map((part) => ({ order, part })),
  );
  return (
    <>
      {!rows.length ? (
        <Empty title={codOnly ? 'No COD refunds need your details' : 'No refunds yet'} />
      ) : (
        rows.map(({ order, part }) => (
          <article className="pg-acct-sec" key={part.id}>
            <h2 className="h6">
              {(part.items || []).map((i) => i.product_name || i.product).join(', ') || 'Shipment'}
            </h2>
            <p className="small">Order {order.order_number || order.id}</p>
            <RefundStatus state={part.refund_status} onReload={history.reload} />
          </article>
        ))
      )}
      <Pager page={page} previous={history.data?.previous} next={history.data?.next} change={setPage} />
    </>
  );
}

function Coupons() {
  const { coupons } = useStore();
  if (!coupons.length) return <Empty title="No coupons right now" />;
  return coupons.map((c) => (
    <article className="pg-acct-sec" key={c.code}>
      <h2 className="h6">
        <span className="rbt-badge">{c.code}</span>
      </h2>
      <p>{offerText(c)}</p>
      {c.expires_at && <p className="small">Valid till {new Date(c.expires_at).toLocaleDateString('en-IN')}</p>}
    </article>
  ));
}

function Reviews() {
  const reviews = useResource('/products/review/');
  if (reviews.loading) return <Loading />;
  if (reviews.error) return <ErrorState error={reviews.error} retry={reviews.reload} />;
  const rows = Array.isArray(reviews.data) ? reviews.data : [];
  if (!rows.length) return <Empty title="You haven't reviewed any products yet" />;
  return rows.map((r) => (
    <article className="pg-acct-sec" key={r.id}>
      <h2 className="h6">
        <Link href={productUrl({ id: r.product_id, name: r.product__name })}>{r.product__name}</Link>
      </h2>
      <p aria-label={`${r.rating} out of 5 stars`}>
        {'★'.repeat(r.rating)}
        {'☆'.repeat(5 - r.rating)}
      </p>
      {r.comment && <p>{r.comment}</p>}
      <ReviewMedia review={r} />
    </article>
  ));
}

function Panel({ section, profile }) {
  switch (section) {
    case 'addresses':
      return <Addresses />;
    case 'password':
      return <ChangePassword />;
    case 'refunds':
      return <Refunds />;
    case 'refund-details':
      return <Refunds codOnly />;
    case 'coupons':
      return <Coupons />;
    case 'reviews':
      return <Reviews />;
    default:
      return <ProfileInfo profile={profile} />;
  }
}

function AccountContent({ section }) {
  const { session } = useStore();
  const profile = useResource('/customer/profile/');
  const active = section || 'profile';
  if (profile.loading) return <Loading />;
  if (profile.error && profile.error.status !== 404)
    return <ErrorState error={profile.error} retry={profile.reload} />;
  return (
    <section className="pg-customer">
      <div className={`container pg-acct ${section ? 'is-section' : 'is-home'}`}>
        <aside className="pg-acct-side">
          <Hello name={profile.data?.name || session?.name} />
          <div className="pg-acct-tiles">
            <Link href="/my-order-history/">Orders</Link>
            <Link href="/wishlist/">Wishlist</Link>
            <Link href="/account/coupons/">Coupons</Link>
            <Link href="/help-center/">Help</Link>
          </div>
          <div className="pg-account-links">
            <Link href="/my-order-history/">Track orders →</Link>
            <Link href="/account/coupons/">Offers & coupons →</Link>
          </div>
          <Menu active={active} />
        </aside>
        <div className="pg-acct-card pg-acct-panel">
          <Link className="pg-acct-back" href="/account/">
            ‹ My account
          </Link>
          <h1 className="h4">{sectionLabel(active)}</h1>
          {active === 'profile' && (
            <div className="pg-profile-tools">
              <p>Keep your contact details up to date for order and delivery updates.</p>
              <Link href="/account/addresses/">Saved addresses</Link>
              <Link href="/account/password/">Change password</Link>
            </div>
          )}
          <Panel section={active} profile={profile} />
        </div>
      </div>
    </section>
  );
}

const mobileQuery = '(max-width: 767px)';
function subscribeMobile(callback) {
  const media = window.matchMedia(mobileQuery);
  media.addEventListener('change', callback);
  return () => media.removeEventListener('change', callback);
}

export default function AccountArea({ section = '' }) {
  const mobile = useSyncExternalStore(subscribeMobile, () => window.matchMedia(mobileQuery).matches, () => null);
  const { ready, session } = useStore();
  if (!section && !session?.seller) {
    if (mobile === null || !ready) return <Loading />;
    if (mobile) return <MobileAccount key={session?.email || 'guest'} />;
  }
  return (
    <AuthGate>
      <AccountContent section={section} />
    </AuthGate>
  );
}
