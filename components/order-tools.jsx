'use client';
import DeliveryPin from './delivery-pin';
import Link from 'next/link';
import { useRef, useState } from 'react';
import { addressText, money, request } from '@/lib/api.mjs';
import { orderItems, orderItemName, orderStage } from '@/lib/order-view.mjs';
import { invoiceLink } from '@/lib/invoice.mjs';
import MarketIcon from './market-icon';

const reasons = [
  'The price has dropped', 'I have concerns about the reviews',
  'I need a different delivery address', 'I need a different size, colour or type',
  'I need to change the contact details', 'Delivery will take too long',
  'I want to change the payment method', 'Other',
];

export function Cancellation({ shipment, reload }) {
  const dialog = useRef(null);
  const [step, setStep] = useState('review');
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const sent = step === 'sent';
  async function send(event) {
    event.preventDefault();
    if (busy || sent) return;
    const text = reason === 'Other' ? new FormData(event.currentTarget).get('reason').trim() : reason;
    if (text.length < 10) return setError('Please enter at least 10 characters.');
    setBusy(true);
    try {
      await request('/orders/customer/shipments/' + shipment.id + '/requests/', {
        method: 'POST', body: { kind: 'cancel', reason: text },
      });
      setStep('sent');
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }
  return <>
    <button type="button" className="market-outline-button" onClick={() => dialog.current.showModal()}>Request cancellation</button>
    <dialog ref={dialog} className="pg-sheet" aria-label="Request cancellation"
      onCancel={e => { if (busy) e.preventDefault(); }}
      onClose={() => { if (sent) reload(); else { setStep('review'); setReason(''); setError(''); } }}>
      <h2>{sent ? 'Cancellation requested' : 'Request cancellation'}</h2>
      {(shipment.items || []).map((item,i) => <p key={i}><strong>{orderItemName(item)}</strong> · Qty {item.quantity}</p>)}
      {step === 'review' && <>
        <p>This request covers all items in this shipment. Prices and offers may change if you reorder.</p>
        <div className="pg-sheet-actions">
          <button className="pg-btn-primary" onClick={() => dialog.current.close()}>Keep order</button>
          <button className="pg-btn-outline" onClick={() => setStep('reason')}>Continue</button>
        </div>
      </>}
      {step === 'reason' && <form onSubmit={send}>
        <fieldset disabled={busy}>
          <legend>Why are you cancelling?</legend>
          {reasons.map(value => <label className="pg-reason" key={value}>
            <input type="radio" name="choice" checked={reason === value} onChange={() => setReason(value)} />{value}
          </label>)}
          {reason === 'Other' && <textarea aria-label="Your reason" name="reason" required minLength={10} maxLength={2000} />}
        </fieldset>
        {error && <p role="alert">{error}</p>}
        <div className="pg-sheet-actions">
          <button type="button" disabled={busy} className="pg-btn-outline" onClick={() => dialog.current.close()}>Keep order</button>
          <button className="pg-btn-primary" disabled={!reason || busy}>{busy ? 'Sending…' : 'Submit request'}</button>
        </div>
      </form>}
      {sent && <>
        <p>Your request was submitted for review. Check the shipment for confirmation and refund updates.</p>
        <button className="pg-btn-primary" onClick={() => dialog.current.close()}>Check status</button>
        <Link href="/my-order-history/">View all orders</Link>
        <Link href="/shop/">Keep shopping</Link>
      </>}
    </dialog>
  </>;
}

export function OrderTools({ order }) {
  const dialog = useRef(null);
  const [topic,setTopic] = useState('');
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  const [ticket,setTicket] = useState(null);
  const [name,setName] = useState('');
  const [phone,setPhone] = useState('');
  const id = order.order_number || order.id;
  const parts = order.seller_orders || [];
  const summary = [name.trim() && 'Hi ' + name.trim() + ',', 'Prigamart order #' + id,
    ...orderItems(order).map(item => orderItemName(item) + ' × ' + item.quantity),
    orderStage(order).replaceAll('_',' ')].filter(Boolean).join('\n');
  function show(value) {
    setError(''); setTicket(null); setTopic(value);
    if (!dialog.current.open) dialog.current.showModal();
  }
  async function send(event) {
    event.preventDefault();
    if (busy) return;
    const message = Array.from(new FormData(event.currentTarget)).filter(([,v])=>v.trim()).map(([k,v])=>k + ': ' + v.trim()).join('\n');
    setBusy(true);
    try {
      const data = await request('/customer/support/', {method:'POST', body:{subject:topic + ' · Order #' + id, message}});
      setTicket(data.id);
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }
  const answers = [
    ['Where is my order?', parts.map(p=>[p.status, p.carrier, p.tracking_number].filter(Boolean).join(' · ')).join(' / ') || orderStage(order)],
    ['How do I contact the delivery agent?', 'Check the carrier tracking link in your shipment for available contact details.'],
    ['Can I get faster delivery?', 'Use the tracking link for carrier options. Support can check availability.'],
    ['Where is my invoice?', parts.some(invoiceLink) ? 'Select Download invoice in the shipment card.' : 'No invoice is available for download yet.'],
    ['Can I cancel or return?', 'Open the shipment below. Eligible actions appear under delivery updates.'],
  ];
  return <>
    <div className="pg-order-tools">
      <button onClick={() => show('Share order details')}><MarketIcon name="arrow" size={18} /> Share order</button>
      <button onClick={() => show('Order help')}><MarketIcon name="headphones" size={18} /> Order help</button>
    </div>
    <dialog ref={dialog} className="pg-sheet" aria-label={topic || 'Order help'} onCancel={e=>{if(busy)e.preventDefault();}}>
      <div className="pg-sheet-head"><h2>{topic}</h2><button aria-label="Close" disabled={busy} onClick={()=>dialog.current.close()}>×</button></div>
      {topic === 'Share order details' ? <>
        <label>Receiver name (optional)<input value={name} onChange={e=>setName(e.target.value)} maxLength={80} /></label>
        <label>Phone for SMS<input type="tel" value={phone} onChange={e=>setPhone(e.target.value)} /></label>
        <p className="pg-message">{summary}</p>
        <p>Review the message in your app before sending.</p>
        {/^[+]?\d{10,15}$/.test(phone.trim()) && <a href={'sms:' + phone.trim() + '?body=' + encodeURIComponent(summary)}>Open SMS app →</a>}
        <button className="pg-btn-primary" onClick={async()=>{
          try {
            if (navigator.share) await navigator.share({text:summary});
            else { await navigator.clipboard.writeText(summary); setError('Summary copied.'); }
          } catch (e) { if(e.name !== 'AbortError') setError('Select the summary above to copy it.'); }
        }}>{typeof navigator !== 'undefined' && navigator.share ? 'Choose sharing app' : 'Copy order summary'}</button>
      </> : topic === 'Order help' ? <>
        <p className="pg-message">How can we help with order #{id}?</p>
        {answers.map(([question,answer])=><details key={question}><summary>{question}</summary><p>{answer}</p></details>)}
        {parts.some(p=>p.status === 'pending') && <>
          <button onClick={()=>show('Change receiver phone')}>Change receiver phone →</button>
          <button onClick={()=>show('Change delivery address')}>Change delivery address →</button>
        </>}
        <button className="pg-btn-primary" onClick={()=>show('Message support')}>Message support</button>
      </> : ticket ? <>
        <p role="status">Ticket #{ticket} received. Check your support tickets for a response.</p>
        <Link href="/help-center/">View tickets →</Link>
      </> : <form onSubmit={send}>
        <p>This sends a request to Prigamart support. Changes require confirmation. Never include OTPs or payment credentials.</p>
        {topic === 'Change receiver phone' ? <>
          <label>Receiver name<input name="Name" required maxLength={100} /></label>
          <label>Mobile number<input name="Phone" type="tel" required pattern="[+]?\d{10,15}" /></label>
          <label>Alternate number (optional)<input name="Alternate" type="tel" pattern="[+]?\d{10,15}" /></label>
        </> : <label>{topic === 'Change delivery address' ? 'New address with postal code' : 'Your message'}
          <textarea name="Message" required minLength={10} maxLength={3500} />
        </label>}
        {topic === "Change delivery address" && <DeliveryPin field="Message" />}
        <button disabled={busy} className="pg-btn-primary">{busy ? 'Sending…':'Send request'}</button>
      </form>}
      {error && <p role="status">{error}</p>}
    </dialog>
  </>;
}

export function Receipt({order}) {
  const destination = order.shipping_address || order.delivery_address || order.address;
  const address = typeof destination === 'object' && destination ? addressText(destination) : destination;
  return <section className="pg-review-address">
    <strong>{order.total_amount != null && money(order.total_amount)} {order.estimated_delivery_date && ' · Estimated delivery ' + order.estimated_delivery_date}</strong>
    {typeof address === 'string' && <p>{address}</p>}
    <OrderTools order={order} />
  </section>;
}
