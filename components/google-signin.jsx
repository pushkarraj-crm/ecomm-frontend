'use client';
import { useEffect, useRef, useState } from 'react';
import { Field } from './ui';
import MarketIcon from './market-icon';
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
export default function GoogleSignIn({ role, request, onSuccess, headingTag: Heading = 'h1' }) {
  const host = useRef(null),
    success = useRef(onSuccess);
  success.current = onSuccess;
  const [configured, setConfigured] = useState(null),
    [error, setError] = useState(''),
    [working, setWorking] = useState(false),
    [signup, setSignup] = useState(null),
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
                  customer_signup: role === 'customer',
                },
              });
              if (!live) return;
              if (role === 'customer' && response.onboarding_required) {
                setSignup(response);
              } else {
                await success.current(response);
              }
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
  async function completeSignup(event) {
    event.preventDefault();
    if (working) return;
    const { name, mobile_number } = Object.fromEntries(new FormData(event.currentTarget));
    setWorking(true);
    setError('');
    try {
      const response = await request('/auth/google/customer/complete/', {
        method: 'POST',
        public: true,
        body: { ticket: signup.ticket, name, mobile_number },
      });
      await success.current(response);
    } catch (failure) {
      setError(failure.message);
    } finally {
      setWorking(false);
    }
  }

  if (signup) {
    return (
      <form className="pg-google-signup" onSubmit={completeSignup} aria-busy={working}>
        <Heading>Complete your Google signup</Heading>
        <div className="pg-google-identity">
          <MarketIcon name="user" size={22} />
          <div><small>Google account</small><strong>{signup.email}</strong></div>
        </div>
        <Field id="google-signup-name" label="Full name" name="name" autoComplete="name"
          defaultValue={signup.name} maxLength={255} />
        <Field id="google-signup-mobile" label="Mobile number" name="mobile_number"
          type="tel" autoComplete="tel" pattern="[+]?\d{10,14}" aria-describedby="google-phone-hint" />
        <small id="google-phone-hint">Enter 10–14 digits, with or without a country code.</small>
        {error && <p role="alert" className="next-error">{error}</p>}
        <button type="submit" className="rbt-btn" disabled={working}>
          {working ? 'Creating account…' : 'Create account'}
        </button>
        <button type="button" disabled={working} onClick={() => {
          setSignup(null);
          setRevision((value) => value + 1);
        }}>
          Use another Google account
        </button>
      </form>
    );
  }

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
