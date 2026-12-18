'use client';
import Link from 'next/link';
import OrderActions from './order-actions';
import { useState } from 'react';
import { addressText, itemsOf, money, request } from '@/lib/api.mjs';
import { useResource, useStore } from './store-provider';
import {
  AccountNav,
  AddressFields,
  AuthGate,
  Button,
  Empty,
  ErrorState,
  Loading,
  Pager,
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
    <div className="row row--30">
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
function orderPaymentLabel(order) {
  if (order.payment_method === 'cod') {
    return order.payment_status === 'paid' ? 'Cash on Delivery · Paid' : 'COD — Collect on delivery';
  }
  if (order.payment_status === 'paid') return 'Paid online';
  if (order.payment_status === 'failed') return 'Online payment failed';
  return 'Online payment pending';
}

function orderItemName(item) {
  return item.product?.name || item.product_name || (typeof item.product === 'string' && item.product) || 'Product';
}

function OrdersContent() {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const resource = useResource(
    '/orders/customer/history/?page=' + page + '&page_size=24',
  );
  const orders = itemsOf(resource.data);
  const term = search.trim().toLowerCase();
  const matches = orders.filter((order) =>
    [order.order_number, order.id, ...(order.seller_orders || []).flatMap(
      (part) => (part.items || []).map(orderItemName)
    )].some((value) => String(value ?? '').toLowerCase().includes(term))
  );
  return (
    <section className="pg-customer pg-orders">
      <div className="container">
        <div className="pg-page-intro">
          <div><h1>My orders</h1><p>Track deliveries, check payments and manage returns.</p></div>
          <Link href="/help-center/">Get help →</Link>
        </div>
        <AccountNav />
        {orders.length > 0 && (
          <label className="pg-order-find">
            Search this page
            <input type="search" placeholder="Order number or product name" value={search} onChange={(e) => setSearch(e.target.value)} />
          </label>
        )}
        {resource.loading ? (
          <Loading />
        ) : resource.error ? (
          <ErrorState error={resource.error} retry={resource.reload} />
        ) : !orders.length ? (
          <Empty title="No orders yet"><p>Your purchases and shipment updates will appear here.</p></Empty>
        ) : !matches.length ? (
          <button className="pg-btn-outline" onClick={() => setSearch('')}>No matches · Clear search</button>
        ) : (
          matches.map((o) => (
            <article className="next-panel pg-order-card" key={o.id}>
              <div className="d-flex justify-content-between flex-wrap">
                <h2 className="h5">Order {o.order_number || o.id}</h2>
                <span className="rbt-badge">
                  {(o.order_status || o.status || 'pending').replaceAll('_', ' ')}
                </span>
              </div>
              <p>
                {o.created_at ? new Date(o.created_at).toLocaleDateString('en-IN') : ''}{' '}
                · {money(o.total_amount)}
                {' · '}
                <strong>{orderPaymentLabel(o)}</strong>
              </p>
              {o.coupon_code && (
                <p>
                  Coupon {o.coupon_code}: saved {money(o.discount_amount)}
                </p>
              )}
              {(o.seller_orders || []).map((part, index) => (
                <div className="next-order-part" key={part.id || index}>
                  <strong>Delivery · {shipmentStage(part).replaceAll('_', ' ')}</strong>
                  {(o.payment_method === 'cod' ||
                    ['paid', 'partially_refunded'].includes(o.status)) && (
                    <ol className="market-order-timeline">
                      {[
                        ['pending', 'Order received'],
                        ['accepted', 'Accepted by seller'],
                        ['shipped', 'Shipped'],
                        ['delivered', 'Delivered'],
                      ].map(([status, label], index) => (
                        <li
                          key={status}
                          className={
                            index <=
                            ['pending', 'accepted', 'shipped', 'delivered'].indexOf(
                              shipmentStage(part),
                            )
                              ? 'is-complete'
                              : ''
                          }
                          aria-current={
                            shipmentStage(part) === status ? 'step' : undefined
                          }
                        >
                          {label}
                        </li>
                      ))}
                    </ol>
                  )}
                  {(part.items || []).map((i, index) => (
                    <p key={i.id || index}>
                      {orderItemName(i)}{' '}
                      × {i.quantity}
                    </p>
                  ))}
                  <OrderActions
                    shipment={part}
                    paid={['paid', 'partially_refunded'].includes(o.status)}
                    onReload={resource.reload}
                  />
                </div>
              ))}
            </article>
          ))
        )}
        {(resource.data?.previous || resource.data?.next) && <Pager
          page={page}
          previous={resource.data?.previous}
          next={resource.data?.next}
          change={(n) => { setSearch(''); setPage(n); }}
        />}
      </div>
    </section>
  );
}
export function Orders() {
  return (
    <AuthGate>
      <OrdersContent />
    </AuthGate>
  );
}

function shipmentStage(part) {
  return part.status === 'pending' && part.accepted_at
    ? 'accepted'
    : part.status || 'pending';
}
