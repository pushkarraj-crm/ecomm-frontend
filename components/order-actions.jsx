'use client';
import { useState } from 'react';
import { download, request } from '@/lib/api.mjs';
import { invoiceLink } from '@/lib/invoice.mjs';
import { Cancellation } from './order-tools';
import RefundStatus from './refund-status';
export default function OrderActions({ shipment, paid, onReload }) {
  const [open, setOpen] = useState(false),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState(''),
    [downloading, setDownloading] = useState(false);
  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setMessage('');
    const f = new FormData(e.currentTarget);
    try {
      const result = await request(
        `/orders/customer/shipments/${shipment.id}/requests/`,
        { method: 'POST', body: { kind: f.get('kind'), reason: f.get('reason') } },
      );
      setMessage(result.message);
      setOpen(false);
      onReload();
    } catch (e) {
      setMessage(e.message);
    } finally {
      setBusy(false);
    }
  }
  const unpaidCOD = shipment.payment_method === 'cod' && !paid;
  const safeTracking = /^https:\/\//i.test(shipment.tracking_url || '');
  const invoice = invoiceLink(shipment);
  async function getInvoice() {
    if (downloading) return;
    setDownloading(true);
    setMessage('');
    try {
      await download(invoice.path, invoice.name);
    } catch (e) {
      setMessage(e.message);
    } finally {
      setDownloading(false);
    }
  }
  return (
    <div className="market-order-actions">
      {shipment.carrier && (
        <p>
          Carrier: {shipment.carrier} · {shipment.tracking_number}
        </p>
      )}
      {safeTracking && (
        <a href={shipment.tracking_url} target="_blank" rel="noopener noreferrer">
          Track shipment ↗
        </a>
      )}
      {invoice && (
        <button
          className="market-outline-button"
          type="button"
          disabled={downloading}
          onClick={getInvoice}
        >
          {downloading ? 'Preparing invoice…' : 'Download invoice'}
        </button>
      )}
      {(shipment.customer_requests || []).map((r) => (
        <div className="market-request" key={r.id}>
          <strong>
            {r.kind === 'cancel'
              ? 'Cancellation'
              : r.kind === 'return'
                ? 'Return'
                : 'Refund enquiry'}
            : {r.status}
          </strong>
          <p>{r.reason}</p>
          {r.response && <p>Seller/support response: {r.response}</p>}
        </div>
      ))}
      <RefundStatus state={shipment.refund_status} onReload={onReload} />
      {(paid || unpaidCOD) && shipment.status === 'pending' &&
        !(shipment.customer_requests || []).some(r => r.kind === 'cancel' && !['rejected','declined'].includes(r.status)) &&
        <Cancellation shipment={shipment} reload={onReload} />}
      {paid && (
        <button
          className="market-outline-button"
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
        >
          {open ? 'Close' : 'Get help with this shipment'}
        </button>
      )}
      {open && (
        <form onSubmit={submit}>
          <label>
            Request type
            <select name="kind" required>
              {!unpaidCOD && shipment.status === 'delivered' && (
                <option value="return">Request return</option>
              )}
              {!unpaidCOD && <option value="refund">Refund enquiry</option>}
            </select>
          </label>
          <label>
            Tell us what happened
            <textarea name="reason" minLength={10} maxLength={2000} required rows={3} />
          </label>
          <p>
            Requests are reviewed against the product policy. Payment refunds require
            approval and processing.
          </p>
          <button className="market-shop-button" disabled={busy}>
            {busy ? 'Submitting…' : 'Submit request'}
          </button>
        </form>
      )}
      {message && <p role="status">{message}</p>}
    </div>
  );
}
