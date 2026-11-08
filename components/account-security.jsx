'use client';
import { useState } from 'react';
import { request, updateSession } from '@/lib/api.mjs';
import { useStore } from './store-provider';
import { Button, Field } from './ui';

// One submit handler per form: busy flag, toast on success, inline error on failure.
function useSubmit(action) {
  const { notify } = useStore();
  const [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  async function onSubmit(e) {
    e.preventDefault();
    if (busy) return;
    const form = e.currentTarget;
    setBusy(true);
    setError('');
    try {
      const message = await action(Object.fromEntries(new FormData(form)), form);
      if (message) notify(message);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return { busy, error, onSubmit };
}

const passwordHint = (
  <p className="small">
    Signed up with Google? Use “Forgot password” on the sign-in page to set a password first.
  </p>
);

export function ChangePassword() {
  const { busy, error, onSubmit } = useSubmit(async (data, form) => {
    if (data.new_password !== data.confirm_password) throw new Error('New passwords do not match.');
    const result = await request('/auth/password/change/', {
      method: 'POST',
      body: { current_password: data.current_password, new_password: data.new_password },
    });
    updateSession(result);
    form.reset();
    return result.message;
  });
  return (
    <form className="next-panel mb--24" onSubmit={onSubmit}>
      <h2 className="h5">Change password</h2>
      <Field id="password-current" name="current_password" label="Current password" type="password" autoComplete="current-password" />
      <Field name="new_password" label="New password" type="password" autoComplete="new-password" minLength={8} />
      <Field name="confirm_password" label="Confirm new password" type="password" autoComplete="new-password" />
      <p className="small">You stay signed in here; other devices are signed out.</p>
      {passwordHint}
      {error && <p role="alert">{error}</p>}
      <Button type="submit" disabled={busy}>
        {busy ? 'Saving…' : 'Change password'}
      </Button>
    </form>
  );
}

export function ChangeEmail({ email, onChanged }) {
  const [pending, setPending] = useState('');
  const start = useSubmit(async (data) => {
    const result = await request('/auth/email/change/', { method: 'POST', body: data });
    setPending(data.new_email.trim().toLowerCase());
    return result.message;
  });
  const confirm = useSubmit(async (data) => {
    const result = await request('/auth/email/change/confirm/', { method: 'POST', body: data });
    updateSession({ email: result.email });
    setPending('');
    onChanged?.(result.email);
    return result.message;
  });
  return (
    <div className="next-panel mb--24">
      <h2 className="h5">Email address</h2>
      <p>Current: {email}</p>
      {!pending ? (
        <form onSubmit={start.onSubmit}>
          <Field name="new_email" label="New email" type="email" autoComplete="email" />
          <Field id="email-current-password" name="current_password" label="Current password" type="password" autoComplete="current-password" />
          {start.error && <p role="alert">{start.error}</p>}
          <Button type="submit" disabled={start.busy}>
            {start.busy ? 'Sending…' : 'Send verification code'}
          </Button>
        </form>
      ) : (
        <form onSubmit={confirm.onSubmit}>
          <p>Enter the 6-digit code we sent to {pending}. It expires in 15 minutes.</p>
          <Field
            name="code"
            label="Verification code"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]{6}"
            maxLength={6}
          />
          {confirm.error && <p role="alert">{confirm.error}</p>}
          <div className="d-flex gap-2 flex-wrap">
            <Button type="submit" disabled={confirm.busy}>
              {confirm.busy ? 'Verifying…' : 'Verify and change email'}
            </Button>
            <Button type="button" secondary onClick={() => setPending('')}>
              Use a different email
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}

export function ChangeMobile({ mobile, onChanged }) {
  const { busy, error, onSubmit } = useSubmit(async (data, form) => {
    const profile = await request('/customer/profile/mobile/', { method: 'POST', body: data });
    form.reset();
    onChanged?.(profile);
    return 'Mobile number updated.';
  });
  return (
    <form className="next-panel mb--24" onSubmit={onSubmit}>
      <h2 className="h5">Mobile number</h2>
      <p>Current: {mobile || 'Not added'}</p>
      <Field id="new-mobile" name="mobile_number" label="New 10-digit mobile number" type="tel" autoComplete="tel" inputMode="numeric" />
      <Field id="mobile-current-password" name="current_password" label="Current password" type="password" autoComplete="current-password" />
      {error && <p role="alert">{error}</p>}
      <Button type="submit" disabled={busy}>
        {busy ? 'Saving…' : 'Change mobile number'}
      </Button>
    </form>
  );
}
