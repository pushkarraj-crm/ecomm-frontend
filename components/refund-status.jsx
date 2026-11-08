'use client';
import { useState } from 'react';
import { money, request } from '@/lib/api.mjs';
import { METHOD_LABELS, REFUND_STEPS, payoutBody, refundHeadline } from '@/lib/refunds.mjs';

function PayoutForm({ refundId, onSaved }) {
  const [method, setMethod] = useState('upi'),
    [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    const { body, error } = payoutBody(Object.fromEntries(new FormData(e.currentTarget)));
    if (error) return setError(error);
    setBusy(true);
    setError('');
    try {
      await request(`/orders/customer/refunds/${encodeURIComponent(refundId)}/payout/`, {
        method: 'POST',
        body,
      });
      onSaved();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  const id = (name) => `refund-${refundId}-${name}`;
  return (
    <form onSubmit={submit} noValidate>
      <fieldset>
        <legend>Where should we send your refund?</legend>
        {['upi', 'bank'].map((value) => (
          <label key={value}>
            <input
              type="radio"
              name="method"
              value={value}
              checked={method === value}
              onChange={() => setMethod(value)}
            />{' '}
            {METHOD_LABELS[value]}
          </label>
        ))}
      </fieldset>
      {method === 'upi' ? (
        <label htmlFor={id('upi')}>
          UPI ID
          <input id={id('upi')} name="upi" placeholder="name@bank" autoComplete="off" required />
        </label>
      ) : (
        <>
          <label htmlFor={id('name')}>
            Account holder name
            <input id={id('name')} name="account_name" autoComplete="name" required />
          </label>
          <label htmlFor={id('account')}>
            Account number
            <input id={id('account')} name="account_number" inputMode="numeric" autoComplete="off" required />
          </label>
          <label htmlFor={id('confirm')}>
            Confirm account number
            <input id={id('confirm')} name="confirm_account_number" inputMode="numeric" autoComplete="off" required />
          </label>
          <label htmlFor={id('ifsc')}>
            IFSC
            <input id={id('ifsc')} name="ifsc" autoComplete="off" required />
          </label>
        </>
      )}
      {error && <p role="alert">{error}</p>}
      <button className="market-shop-button" disabled={busy}>
        {busy ? 'Saving…' : 'Save refund details'}
      </button>
    </form>
  );
}

export default function RefundStatus({ state, onReload }) {
  const [editing, setEditing] = useState(false);
  if (!state) return null;
  const payout = state.payout;
  return (
    <div className="market-request">
      <strong>{refundHeadline(state)}</strong>
      {!['rejected', 'failed'].includes(state.status) && (
        <ol className="market-order-timeline" aria-label="Refund progress">
          {REFUND_STEPS.map(([key, label], index) => (
            <li
              key={key}
              className={index <= state.stage ? 'is-complete' : ''}
              aria-current={index === state.stage ? 'step' : undefined}
            >
              {label}
            </li>
          ))}
        </ol>
      )}
      {state.amount != null && <p>Amount: {money(state.amount)}</p>}
      {state.method && <p>Refund to: {METHOD_LABELS[state.method] || state.method}</p>}
      {payout && (
        <p>
          {payout.method === 'upi'
            ? `UPI ID: ${payout.upi}`
            : `${payout.account_name} · A/c ${payout.account_number} · ${payout.ifsc}`}
        </p>
      )}
      {state.reference && <p>Reference no.: {state.reference}</p>}
      {state.failure_reason && <p>{state.failure_reason}</p>}
      {state.can_add_payout && (
        <>
          {!payout && (
            <p>Cash on delivery refunds are paid to your UPI ID or bank account. Add them below.</p>
          )}
          {payout && !editing ? (
            <button className="market-outline-button" type="button" onClick={() => setEditing(true)}>
              Change refund details
            </button>
          ) : (
            <PayoutForm
              refundId={state.refund_id}
              onSaved={() => {
                setEditing(false);
                onReload();
              }}
            />
          )}
        </>
      )}
    </div>
  );
}
