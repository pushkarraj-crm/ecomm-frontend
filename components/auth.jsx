'use client';
import Link from 'next/link';
import MarketIcon from './market-icon';
import GoogleSignIn from './google-signin';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { SELLER_APP_URL, request, safeNext, saveSession } from '@/lib/api.mjs';
import { Button, Field } from './ui';
export default function Auth({ mode = 'login' }) {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(''),
    [message, setMessage] = useState(''),
    [prefill, setPrefill] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const query = useSearchParams(),
    router = useRouter();
  const next = safeNext(query.get('next'));
  const accountMenu = next === '/account/' && query.get('source') === 'menu';
  const afterSignIn = !accountMenu && /^\/account\/?(?:\?|$)/.test(next) ? '/' : next;
  const reset = mode === 'reset',
    register = mode === 'register',
    tokenReset = reset && query.has('uid') && query.has('token');
  // email handed over by the checkout login step (kept out of the URL); read once, then removed
  useEffect(() => {
    let typed = '';
    try {
      typed = (sessionStorage.getItem('marketplace_signin_email') || '').trim();
      sessionStorage.removeItem('marketplace_signin_email');
    } catch {}
    if (typed.length <= 254 && /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(typed)) setPrefill(typed);
  }, []);
  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    const data = Object.fromEntries(new FormData(e.currentTarget));
    data.email = data.email?.trim().toLowerCase();
    try {
      if (reset) {
        await request(tokenReset ? '/auth/reset-password/' : '/auth/forgot-password/', {
          method: 'POST',
          public: true,
          body: tokenReset
            ? {
                uid: query.get('uid'),
                token: query.get('token'),
                new_password: data.new_password,
              }
            : { email: data.email },
        });
        setMessage(
          tokenReset
            ? 'Password updated. You can now sign in.'
            : 'If an account exists, reset instructions have been sent.',
        );
        return;
      }
      if (register) {
        await request('/auth/register/', {
          method: 'POST',
          public: true,
          body: data,
        });
      }
      let session;
      try {
        session = await request('/auth/customer/login/', {
          method: 'POST',
          public: true,
          body: { email: data.email, password: data.password },
        });
      } catch (e) {
        if (register) {
          setMessage(
            'Registration processed. Sign in with your account password. If this email was already registered, use the original password or reset it—signing up again does not change an existing password.',
          );
          return;
        }
        throw e;
      }
      saveSession(session, data.email);
      router.replace(afterSignIn);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  const heading = reset
    ? tokenReset
      ? 'Set a New Password'
      : 'Reset Password'
    : register
      ? 'Create Account'
      : 'Sign In';
  return (
    <section className="pg-access">
      <div className="pg-access-wrap">
        <aside className="pg-access-art">
          <img src="/brand/logo.png" width="168" height="35" alt="Prigamart" />
          <h2>{reset ? 'Back to your account' : 'Your shopping, in one place.'}</h2>
          <p><MarketIcon name="bag" />Track orders and returns</p>
          <p><MarketIcon name="pin" />Save delivery addresses</p>
          <p><MarketIcon name="ticket" />Find your coupons</p>
          <svg viewBox="0 0 340 188" fill="none" aria-hidden="true">
            <ellipse cx="169" cy="164" rx="137" ry="14" fill="#d0e3fc" />
            <path d="M76 58h111l12 102H63z" fill="#1766dc"/>
            <path d="M104 72V48a27 27 0 0 1 54 0v24" stroke="#123672" strokeWidth="8" strokeLinecap="round"/>
            <path d="M99 103q21 31 50 0" stroke="white" strokeWidth="7" strokeLinecap="round"/>
            <path d="M156 89l63-19 65 19-64 22z" fill="#ffd08b"/>
            <path d="M156 89l64 22v61l-64-20z" fill="#ff9d38"/>
            <path d="M220 111l64-22v63l-64 20z" fill="#ec7118"/>
            <path d="M181 82l64 21v24l13-4V99l-64-21" fill="#fff0d6"/>
            <path d="M286 13l5 16 16 5-16 5-5 16-5-16-16-5 16-5z" fill="#ff921c"/>
            <circle cx="40" cy="85" r="7" fill="#7bb4ff"/>
          </svg>
        </aside>
        <div className="rbt-login-form next-auth">
          <h1 className="h3">{heading}</h1>
          <p className="description">
            {reset
              ? 'Manage access to your account.'
              : register ? 'Use your email and mobile number to get started.' : 'Welcome back! Sign in to manage your orders.'}
          </p>
          {!reset && !message && (
            <GoogleSignIn
              role="customer"
              request={request}
              onSuccess={async (data) => {
                if (data.onboarding_required) {
                  window.location.href = SELLER_APP_URL + '/signup';
                  return;
                }
                saveSession(data, data.email);
                router.replace(afterSignIn);
              }}
            />
          )}
          {message ? (
            <div role="status">
              <p>{message}</p>
              <Link className="rbt-btn" href="/signin/">
                Sign in
              </Link>
              {register && (
                <p>
                  <Link href="/reset-password/">Forgot your existing password?</Link>
                </p>
              )}
            </div>
          ) : (
            <form onSubmit={submit}>
              {register && (
                <>
                  <Field label="Full name" name="name" autoComplete="name" />
                  <Field
                    label="Mobile number"
                    name="mobile_number"
                    type="tel"
                    autoComplete="tel"
                  />
                </>
              )}
              {!tokenReset && (
                <Field
                  label="Email address"
                  name="email"
                  type="email"
                  autoComplete="email"
                  key={prefill}
                  defaultValue={prefill}
                />
              )}
              {(!reset || tokenReset) && (
                <Field
                  label={tokenReset ? 'New password' : 'Password'}
                  name={tokenReset ? 'new_password' : 'password'}
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={
                    register || tokenReset ? 'new-password' : 'current-password'
                  }
                />
              )}
              {(!reset || tokenReset) && (
                <label className="pg-reveal-password">
                  <input type="checkbox" checked={showPassword} onChange={(event) => setShowPassword(event.target.checked)} />
                  Show password
                </label>
              )}
              {error && (
                <p className="next-error" role="alert">
                  {error}
                </p>
              )}
              <Button type="submit" disabled={busy} className="w-100">
                {busy
                  ? 'Please wait…'
                  : reset
                    ? tokenReset
                      ? 'Save password'
                      : 'Send reset instructions'
                    : register
                      ? 'Create account'
                      : 'Sign in'}
              </Button>
            </form>
          )}
          <div className="pg-access-links">
            {!reset && (
              <p>
                {register ? 'Already registered?' : 'New here?'}{' '}
                <Link href={(register ? '/signin/' : '/signup/') + (accountMenu ? '?next=%2Faccount%2F&source=menu' : '')}>
                  {register ? 'Sign in' : 'Create an account'}
                </Link>
              </p>
            )}
            {!register && !reset && (
              <Link href="/reset-password/">Forgot password?</Link>
            )}
          </div>
          {register && <p className="pg-legal">Read our <Link href="/terms-policy/">terms</Link> and <Link href="/privacy-policy/">privacy policy</Link>.</p>}
        </div>
      </div>
    </section>
  );
}
