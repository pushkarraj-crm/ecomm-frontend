'use client';
import { useState } from 'react';

export default function DeliveryPin({ field }) {
  const [pin, setPin] = useState(null);
  const [status, setStatus] = useState('');
  function locate() {
    if (!navigator.geolocation) return setStatus('Location unavailable. Enter your landmark manually.');
    setStatus('Locating…');
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setPin([coords.latitude, coords.longitude]);
        setStatus('');
      },
      () => setStatus('Location unavailable. Enter your landmark manually.'),
      { timeout: 12000, enableHighAccuracy: true },
    );
  }
  function apply(event) {
    const input = event.currentTarget.form.elements.namedItem(field);
    const text = input.value.replace(/\s*GPS \(-?[\d.]+, -?[\d.]+\)$/, '');
    input.value = (text + ' GPS (' + pin.map(n => n.toFixed(5)).join(', ') + ')').trim();
    setPin(null);
    setStatus('Pin added. Check the full address before submitting.');
    input.focus();
  }
  const [lat, lon] = pin || [];
  return <details className="pg-location">
    <summary>Add a delivery pin (optional)</summary>
    <p>OpenStreetMap will receive your coordinates to display the map. Confirm to add them to your delivery details.</p>
    <button type="button" onClick={locate} disabled={status === 'Locating…'}>Use current location</button>
    {status && <p role="status">{status}</p>}
    {pin && <>
      <iframe style={{pointerEvents: "none"}} tabIndex={-1} title="Delivery pin" referrerPolicy="no-referrer"
        src={'https://www.openstreetmap.org/export/embed.html?bbox=' + [lon-.002,lat-.002,lon+.002,lat+.002].join(',') + '&layer=mapnik&marker=' + pin.join(',')} />
      <small>Move the marker with the arrows · {lat.toFixed(5)}, {lon.toFixed(5)}</small>
      <div>{[['←',0,-1],['↑',1,0],['↓',-1,0],['→',0,1]].map(([arrow,y,x]) =>
        <button type="button" key={arrow} aria-label={'Move pin ' + arrow} onClick={() => setPin([lat+y*.0001,lon+x*.0001])}>{arrow}</button>)}</div>
      <button type="button" onClick={apply}>Confirm pin</button>
      <button type="button" onClick={() => setPin(null)}>Discard</button>
    </>}
  </details>;
}
