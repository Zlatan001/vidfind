import { useState, type FormEvent } from 'react';
import { Capacitor } from '@capacitor/core';
import { useApp } from '../store';
import { go } from '../lib/router';
import { supabase } from '../lib/supabase';
import { Logo, Notice } from '../components/ui';

export const redirectTo = () => import.meta.env.VITE_SITE_URL || location.origin + location.pathname;

export function Auth({ mode }: { mode: 'login' | 'register' }) {
  const { enterDemo } = useApp();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: 'error' | 'ok'; text: string } | null>(null);
  const [email, setEmail] = useState('');
  const register = mode === 'register';

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!supabase) return;
    const data = new FormData(e.currentTarget);
    const password = String(data.get('password'));
    setBusy(true); setMsg(null);
    try {
      if (register) {
        const r = await supabase.auth.signUp({ email, password, options: { data: { name: String(data.get('name')).trim() }, emailRedirectTo: redirectTo() } });
        if (r.error) throw r.error;
        if (!r.data.session) setMsg({ kind: 'ok', text: 'Check your email to confirm your account, then log in.' });
      } else {
        const r = await supabase.auth.signInWithPassword({ email, password });
        if (r.error) throw r.error;
      }
    } catch (err: any) { setMsg({ kind: 'error', text: err.message || 'Could not connect. Please retry.' }); }
    finally { setBusy(false); }
  }
  async function reset() {
    if (!supabase) return;
    if (Capacitor.isNativePlatform()) return setMsg({ kind: 'error', text: 'To reset your password, open the VIDFIND website and choose “Forgot password?” there.' });
    if (!email) return setMsg({ kind: 'error', text: 'Enter your email address first.' });
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: redirectTo() });
    setMsg(error ? { kind: 'error', text: error.message } : { kind: 'ok', text: 'If that account exists, a reset link is on its way.' });
  }
  const off = !supabase;

  return (
    <main className="auth">
      <button className="plain" onClick={() => go('/')}><Logo /></button>
      <div className="card auth-card">
        <div className="tabs" role="tablist">
          <button role="tab" aria-selected={!register} onClick={() => { setMsg(null); go('/auth', true); }}>Log in</button>
          <button role="tab" aria-selected={register} onClick={() => { setMsg(null); go('/auth/register', true); }}>Register</button>
        </div>
        <h1>{register ? 'Create your account' : 'Welcome back'}</h1>
        {off && <Notice kind="warn">Accounts are not connected yet, so this form is switched off. Use the demo to look around.</Notice>}
        <form onSubmit={submit}>
          <fieldset disabled={off || busy}>
            {register && <label>Full name<input name="name" required maxLength={80} autoComplete="name" /></label>}
            <label>Email<input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
            <label>Password<input name="password" type="password" required minLength={register ? 8 : 1} autoComplete={register ? 'new-password' : 'current-password'} />{register && <small>At least 8 characters</small>}</label>
            <button className="btn primary block">{busy ? <span className="spinner" aria-label="Please wait" /> : register ? 'Create account' : 'Log in'}</button>
          </fieldset>
        </form>
        {!register && !off && <button className="link" onClick={reset}>Forgot password?</button>}
        {msg && <Notice kind={msg.kind}>{msg.text}</Notice>}
        {off && <button className="btn ghost block" onClick={enterDemo}>Explore the demo</button>}
      </div>
    </main>
  );
}
