'use client';
import { useEffect, useRef, useState } from 'react';
import { addressText, itemsOf, request } from '@/lib/api.mjs';
import MarketIcon from './market-icon';

export default function DeliveryCheck({
  compact = false,
  currentLocation = false,
  enableGps = false,
  session = null,
}) {
  const [code, setCode] = useState(''),
    [result, setResult] = useState(null),
    [busy, setBusy] = useState(false),
    [open, setOpen] = useState(!compact);
  const dialog = useRef(null);
  const [addresses, setAddresses] = useState([]);
  const [addressStatus, setAddressStatus] = useState('');
  const [savedCode, setSavedCode] = useState('');
  const [savedCity, setSavedCity] = useState('');
  const [locationEnabled, setLocationEnabled] = useState(false);
  const [locating, setLocating] = useState(false);
  const [suggested, setSuggested] = useState(false);
  const [locationMessage, setLocationMessage] = useState('');
  useEffect(() => {
    function syncCode() {
      try {
        const saved = localStorage.getItem('marketplace-pincode') || '';
        setSavedCode(saved);
        setSavedCity(
          saved ? localStorage.getItem('marketplace-delivery-city') || '' : '',
        );
        setCode(saved);
      } catch {}
    }
    syncCode();
    window.addEventListener('marketplace-delivery-updated', syncCode);
    return () => window.removeEventListener('marketplace-delivery-updated', syncCode);
  }, []);

  useEffect(() => {
    if (!currentLocation || !enableGps || !open) return;
    const controller = new AbortController();
    fetch('/delivery-location/', { signal: controller.signal })
      .then((response) => response.json())
      .then((data) => setLocationEnabled(data.enabled === true))
      .catch(() => {});
    return () => controller.abort();
  }, [currentLocation, enableGps, open]);

  useEffect(() => {
    if (!currentLocation || !open || !session) return;
    const controller = new AbortController();
    setAddresses([]);
    setAddressStatus('Loading saved addresses…');
    request('/customer/addresses/', { signal: controller.signal })
      .then((data) => {
        if (controller.signal.aborted) return;
        setAddresses(
          itemsOf(data).filter((address) =>
            /^[1-9][0-9]{5}$/.test(address.postal_code),
          ),
        );
        setAddressStatus('');
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setAddressStatus('Could not load saved addresses.');
      });
    return () => controller.abort();
  }, [currentLocation, open, session]);

  async function locate() {
    if (locating || busy) return;
    setLocating(true);
    setResult(null);
    setSuggested(false);
    setLocationMessage('');
    try {
      const { coords } = await new Promise((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          timeout: 10000,
          maximumAge: 60000,
        });
      });
      const response = await fetch('/delivery-location/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          latitude: Number(coords.latitude.toFixed(4)),
          longitude: Number(coords.longitude.toFixed(4)),
        }),
        signal: AbortSignal.timeout(8000),
      });
      if (!response.ok) throw new Error('Location lookup failed');
      const { pincode, city } = await response.json();
      if (/^[1-9][0-9]{5}$/.test(pincode ?? '')) {
        setCode(pincode);
        setLocationMessage(
          city
            ? `Detected ${city}. Confirm your PIN and check delivery.`
            : 'Confirm the suggested PIN and check delivery.',
        );
      } else if (city) {
        setCode('');
        setLocationMessage(`Detected ${city}. Enter your PIN to check delivery.`);
      } else {
        throw new Error('No city or delivery PIN');
      }
      setSuggested(true);
    } catch (error) {
      setLocationMessage(
        error?.code === 1
          ? 'Location permission was denied. Enter your PIN manually.'
          : 'Could not find your delivery PIN. Enter it manually.',
      );
    } finally {
      setLocating(false);
    }
  }
  async function check(pincode) {
    if (busy || locating) return;
    setBusy(true);
    setResult(null);
    try {
      const data = await request(
        '/products/delivery/?postal_code=' + encodeURIComponent(pincode),
        { public: true },
      );
      setResult(data);
      if (data.available) {
        localStorage.setItem('marketplace-delivery-city', data.city || '');
        localStorage.setItem('marketplace-pincode', pincode);
        window.dispatchEvent(new Event('marketplace-delivery-updated'));
      }
    } catch (e) {
      setResult({ message: e.message });
    } finally {
      setBusy(false);
    }
  }
  const inputId = currentLocation
    ? 'mobile-delivery-pincode'
    : compact
      ? 'header-pincode'
      : 'product-pincode';
  const deliveryForm = (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        check(code);
      }}
    >
      <label htmlFor={inputId}>
        {currentLocation ? 'Enter delivery PIN' : 'Delivery pincode'}
      </label>
      <div>
        <input
          id={inputId}
          value={code}
          onChange={(e) => {
            setCode(e.target.value.replace(/\D/g, '').slice(0, 6));
            setResult(null);
            setSuggested(false);
            setLocationMessage('');
          }}
          disabled={busy || locating}
          inputMode="numeric"
          autoComplete="postal-code"
          pattern="[0-9]{6}"
          required
          placeholder={currentLocation ? '6-digit PIN' : 'Enter 6-digit pincode'}
        />
        <button type="submit" disabled={busy || locating}>
          {busy ? 'Checking…' : currentLocation ? 'Check delivery' : 'Check'}
        </button>
      </div>
      {currentLocation && locationEnabled && (
        <div className="pg-location-action">
          <button type="button" onClick={locate} disabled={busy || locating}>
            {locating ? 'Finding your location…' : 'Use current location'}
          </button>
          <small>Uses Google Maps to suggest your city and delivery PIN.</small>
        </div>
      )}
      <p
        className={currentLocation ? 'pg-location-result' : undefined}
        data-available={currentLocation && result?.available ? 'true' : undefined}
        role="status"
      >
        {result?.available
          ? `${result.city}: estimated ${new Date(result.earliest).toLocaleDateString('en-IN')}–${new Date(result.latest).toLocaleDateString('en-IN')}. ${result.message}`
          : result?.message || locationMessage}
        {suggested && <small className="pg-location-attribution">Google Maps</small>}
      </p>
    </form>
  );
  return (
    <div className={compact ? 'market-delivery compact' : 'market-delivery'}>
      {compact ? (
        <button
          type="button"
          className="market-delivery-toggle"
          aria-expanded={open}
          aria-haspopup={currentLocation ? 'dialog' : undefined}
          onClick={() => {
            if (currentLocation) dialog.current.showModal();
            setOpen((value) => currentLocation || !value);
          }}
        >
          {currentLocation ? (
            <>
              <MarketIcon name="pin" size={19} />
              <span className="pg-delivery-destination">
                Deliver to{' '}
                <strong>
                  {[savedCity, savedCode].filter(Boolean).join(' ') || 'your location'}
                </strong>
              </span>
              <span className="pg-delivery-chevron" aria-hidden="true" />
            </>
          ) : (
            <>Deliver to {savedCode || 'your location'} ⌄</>
          )}
        </button>
      ) : (
        <h2>Check delivery</h2>
      )}
      {currentLocation ? (
        <dialog
          ref={dialog}
          className="pg-location-sheet"
          aria-labelledby="pg-location-title"
          onClose={() => setOpen(false)}
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              const { top, right, bottom, left } =
                event.currentTarget.getBoundingClientRect();
              if (
                event.clientX < left ||
                event.clientX > right ||
                event.clientY < top ||
                event.clientY > bottom
              ) {
                event.currentTarget.close();
              }
            }
          }}
        >
          <div className="pg-location-heading">
            <div className="pg-location-title">
              <span>
                <MarketIcon name="pin" size={22} />
              </span>
              <h2 id="pg-location-title">Delivery location</h2>
            </div>
            <button
              type="button"
              onClick={() => dialog.current.close()}
              aria-label="Close delivery location"
            >
              ×
            </button>
          </div>
          {open && (
            <div className="pg-location-content">
              {deliveryForm}
              {session && addressStatus && <p role="status">{addressStatus}</p>}
              {session && addresses.length > 0 && (
                <section aria-label="Saved addresses">
                  <h3>Saved addresses</h3>
                  <div className="pg-location-addresses">
                    {addresses.map((address) => (
                      <button
                        key={address.id}
                        type="button"
                        disabled={busy || locating}
                        onClick={() => {
                          const pin = String(address.postal_code);
                          setCode(pin);
                          setSuggested(false);
                          setLocationMessage('');
                          check(pin);
                        }}
                      >
                        <strong>{address.label || 'Saved address'}</strong>
                        <span>{addressText(address)}</span>
                        {address.is_default && <small>Default address</small>}
                      </button>
                    ))}
                  </div>
                </section>
              )}
            </div>
          )}
        </dialog>
      ) : (
        open && deliveryForm
      )}
    </div>
  );
}
