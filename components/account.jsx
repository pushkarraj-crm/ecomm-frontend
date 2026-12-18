'use client';
import { useState } from 'react';
import { addressText, itemsOf, request } from '@/lib/api.mjs';
import { useResource, useStore } from './store-provider';
import {
  AddressFields,
  Button,
  ErrorState,
  Loading,
} from './ui';
// Saved delivery addresses (account section "Manage addresses").
export function Addresses() {
  const addresses = useResource('/customer/addresses/');
  const { notify } = useStore();
  const [busy, setBusy] = useState(false),
    [editing, setEditing] = useState(null),
    [formVersion, setFormVersion] = useState(0);
  const rows = itemsOf(addresses.data);
  async function saveAddress(e) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    const data = Object.fromEntries(new FormData(e.currentTarget));
    data.is_default = data.is_default === 'on';
    try {
      await request(
        '/customer/addresses/' + (editing ? encodeURIComponent(editing.id) + '/' : ''),
        { method: editing ? 'PATCH' : 'POST', body: data },
      );
      notify('Address saved.');
      setEditing(null);
      setFormVersion((n) => n + 1);
      addresses.reload();
    } catch (e) {
      notify(e.message, true);
    } finally {
      setBusy(false);
    }
  }
  async function addressAction(id, remove) {
    if (busy) return;
    setBusy(true);
    try {
      await request('/customer/addresses/' + encodeURIComponent(id) + '/', {
        method: remove ? 'DELETE' : 'PATCH',
        body: remove ? undefined : { is_default: true },
      });
      addresses.reload();
    } catch (e) {
      notify(e.message, true);
    } finally {
      setBusy(false);
    }
  }
  if (addresses.loading) return <Loading />;
  if (addresses.error?.status === 404)
    return <p>Add your name and mobile number in Profile information first.</p>;
  if (addresses.error) return <ErrorState error={addresses.error} retry={addresses.reload} />;
  return (
    <div className="row row--30 pg-address-book">
      <div className="col-lg-7">
        {rows.length ? (
          rows.map((a) => (
            <article className="next-panel mb--16" key={a.id}>
              <h3 className="h6">
                {a.label || 'Address'}{' '}
                {a.is_default && <span className="rbt-badge">Default</span>}
              </h3>
              <p>{addressText(a)}</p>
              <div className="d-flex gap-2 flex-wrap">
                <Button
                  small
                  secondary
                  disabled={busy}
                  onClick={() => {
                    setEditing(a);
                    requestAnimationFrame(() => document.querySelector('.pg-address-book form')?.scrollIntoView({block:'start'}));
                    setFormVersion((n) => n + 1);
                  }}
                >
                  Edit
                </Button>
                {!a.is_default && (
                  <Button small secondary disabled={busy} onClick={() => addressAction(a.id, false)}>
                    Make default
                  </Button>
                )}
                <Button small secondary disabled={busy} onClick={() => addressAction(a.id, true)}>
                  Delete
                </Button>
              </div>
            </article>
          ))
        ) : (
          <p>No saved addresses yet.</p>
        )}
      </div>
      <div className="col-lg-5">
        <form className="next-panel" key={formVersion} onSubmit={saveAddress}>
          <h3 className="h5">{editing ? 'Edit' : 'Add'} Delivery Address</h3>
          <AddressFields value={editing || {}} />
          <Button type="submit" disabled={busy}>
            Save address
          </Button>
          {editing && (
            <Button
              type="button"
              secondary
              onClick={() => {
                setEditing(null);
                setFormVersion((n) => n + 1);
              }}
            >
              Cancel edit
            </Button>
          )}
        </form>
      </div>
    </div>
  );
}
