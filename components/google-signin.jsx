'use client';
import { useEffect, useRef, useState } from 'react';
let googleScript;
function loadGoogle() {
  if (window.google?.accounts?.id) return Promise.resolve();
  if (!googleScript)
    googleScript = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.defer = true;
      script.onload = () =>
        window.google?.accounts?.id
          ? resolve()
          : reject(new Error('Google sign-in could not load.'));
      script.onerror = () => {
        googleScript = null;
        script.remove();
        reject(new Error('Google sign-in could not load.'));
      };
      document.head.appendChild(script);
    });
  return googleScript;
}
export default function GoogleSignIn({ role, request, onSuccess }) {
  const host = useRef(null),
    success = useRef(onSuccess);
  success.current = onSuccess;
  const [configured, setConfigured] = useState(null),
    [error, setError] = useState(''),
    [working, setWorking] = useState(false),
    [revision, setRevision] = useState(0);
  useEffect(() => {
    let live = true;
    setError('');
    setConfigured(null);
    request('/auth/google/config/', { public: true })
      .then(async (config) => {
        if (!live) return;
        setConfigured(config.configured);
        if (!config.configured) return;
        const challenge = await request('/auth/google/challenge/', {
          method: 'POST',
          public: true,
          body: { role },
        });
        await loadGoogle();
        if (!live) return;
        window.google.accounts.id.initialize({
          client_id: challenge.client_id,
          nonce: challenge.nonce,
          auto_select: false,
          callback: async (result) => {
            if (!live) return;
            setWorking(true);
            setError('');
            try {
              const response = await request('/auth/google/', {
                method: 'POST',
                public: true,
                body: {
                  credential: result.credential,
                  challenge_id: challenge.challenge_id,
                },
              });
              if (live) await success.current(response);
            } catch (failure) {
              if (live) setError(failure.message);
            } finally {
              if (live) setWorking(false);
            }
          },
        });
        host.current.replaceChildren();
        window.google.accounts.id.renderButton(host.current, {
          theme: 'outline',
          size: 'large',
          text: 'continue_with',
          shape: 'rectangular',
          width: Math.min(360, host.current.clientWidth || 360),
        });
      })
      .catch((failure) => {
        if (live) setError(failure.message);
      });
    return () => {
      live = false;
    };
  }, [role, request, revision]);
  return (
    <div className="google-signin-block" style={{ margin: '20px 0' }}>
      <div
        ref={host}
        style={{
          display: error ? 'none' : 'block',
          pointerEvents: working ? 'none' : 'auto',
        }}
      />
      {configured === false && (
        <>
          <button
            type="button"
            disabled
            className="google-signin-placeholder"
            style={{
              width: '100%',
              padding: '12px',
              border: '1px solid #dadce0',
              background: '#fff',
              borderRadius: 6,
              color: '#666',
            }}
          >
            Continue with Google
          </button>
          <small>Google sign-in isn’t available yet.</small>
        </>
      )}
      {configured === null && !error && <p role="status">Loading sign-in options…</p>}
      {working && <p role="status">Signing in…</p>}
      {error && (
        <div role="alert">
          <p>{error}</p>
          <button type="button" onClick={() => setRevision((value) => value + 1)}>
            Try Google again
          </button>
        </div>
      )}
      <p style={{ fontSize: 12, textAlign: 'center', marginTop: 14, color: '#777' }}>
        or continue with email
      </p>
    </div>
  );
}
