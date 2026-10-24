'use client';
import { useState } from 'react';
import { offerText } from '@/lib/offers.mjs';
import { useStore } from './store-provider';

const COD_OFFER = '💵 Cash on Delivery available';
export const offers = [
  '🚚 Free delivery on every order',
  COD_OFFER,
  '↩ Easy returns on eligible items',
];
export default function OfferTicker() {
  const { codEnabled, coupons } = useStore(),
    [paused, setPaused] = useState(false),
    base = codEnabled ? offers : offers.filter((o) => o !== COD_OFFER),
    shown = coupons[0] ? [...base.slice(0, -1), `🎁 ${offerText(coupons[0])}`, ...base.slice(-1)] : base;
  return (
    <div className={`pg-ticker${paused ? ' is-paused' : ''}`} role="region" aria-label="Offers">
      <div className="pg-ticker-track">
        {[0, 1].map((copy) => (
          <div
            className="pg-ticker-set"
            key={copy}
            aria-hidden={copy ? 'true' : undefined}
          >
            {shown.map((offer) => (
              <span key={offer}>{offer}</span>
            ))}
          </div>
        ))}
      </div>
      <button
        type="button"
        className="pg-ticker-toggle"
        aria-label={paused ? 'Play offers' : 'Pause offers'}
        onClick={() => setPaused((p) => !p)}
      >
        {paused ? '▶' : '❚❚'}
      </button>
    </div>
  );
}
