'use client';
import { offerText } from '@/lib/offers.mjs';
import { useStore } from './store-provider';

const COD_OFFER = '💵 Cash on Delivery available';
export const offers = [
  '🚚 Delivery included in the price',
  COD_OFFER,
  '↩ Easy returns on eligible items',
];
export default function OfferTicker() {
  const { codEnabled, coupons } = useStore(),
    base = codEnabled ? offers : offers.filter((o) => o !== COD_OFFER),
    shown = coupons[0] ? [...base.slice(0, -1), `🎁 ${offerText(coupons[0])}`, ...base.slice(-1)] : base;
  return (
    // No pause button: it stops on hover/keyboard focus, and stays still for reduced motion.
    <div className="pg-ticker" role="region" aria-label="Offers" tabIndex={0}>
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
    </div>
  );
}
