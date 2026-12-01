import { useState, type FormEvent } from 'react';
import { useApp } from '../store';
import { supabase } from '../lib/supabase';
import { IS_LIVE, MAX_UPLOAD_MB } from '../lib/config';
import { load, save } from '../lib/storage';
import { Notice } from '../components/ui';
import { ConfirmButton } from '../components/ConfirmButton';

const regions = { NG: 'Nigeria', GH: 'Ghana', KE: 'Kenya', ZA: 'South Africa', GB: 'United Kingdom', US: 'United States', CA: 'Canada', IN: 'India' };

export function Profile() {
  const { user, signOut, remove, history, recovering, setRecovering } = useApp();
  const [msg, setMsg] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const [region, setRegion] = useState(() => load('region', 'NG'));
  const run = async (fn: () => Promise<unknown>, ok: string) => { setMsg(null); try { await fn(); setMsg({ kind: 'ok', text: ok }); } catch (e: any) { setMsg({ kind: 'error', text: e.message }); } };
  const update = async (changes: { data?: object; password?: string }) => { const { error } = await supabase!.auth.updateUser(changes); if (error) throw error; };
  const submit = (field: 'name' | 'password') => (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); const form = e.currentTarget; const v = String(new FormData(form).get(field)).trim();
    void run(async () => { await update(field === 'name' ? { data: { name: v } } : { password: v }); if (field === 'password') { form.reset(); setRecovering(false); } }, field === 'name' ? 'Name saved.' : 'Password updated.');
  };
  const deleteAccount = () => {
    void run(async () => { const { error } = await supabase!.functions.invoke('delete-account'); if (error) throw new Error('Could not delete the account. Please retry.'); await signOut(); }, 'Account deleted.');
  };
  return (
    <div className="narrow">
      <p className="eyebrow">Account</p><h1>Profile and settings</h1>
      <div className="card profile-head"><span className="avatar">{user!.name[0].toUpperCase()}</span><div><strong>{user!.name}</strong><small>{user!.demo ? 'No account. Data stays in this browser.' : user!.email}</small></div></div>
      {recovering && <Notice kind="warn">Set a new password below to finish resetting it.</Notice>}
      {msg && <Notice kind={msg.kind}>{msg.text}</Notice>}
      {!user!.demo && <>
        <form className="card" onSubmit={submit('name')}><h2>Your details</h2><label>Display name<input name="name" defaultValue={user!.name} required maxLength={80} /></label><button className="btn ghost">Save name</button></form>
        <form className="card" onSubmit={submit('password')}><h2>Password</h2><label>New password<input name="password" type="password" required minLength={8} autoComplete="new-password" /></label><button className="btn ghost">Update password</button></form>
      </>}
      <div className="card"><h2>Preferences</h2><label>Region for viewing links<select value={region} onChange={(e) => { setRegion(e.target.value); save('region', e.target.value); }}>{Object.entries(regions).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select><small>Availability differs by country.</small></label></div>
      <div className="card"><h2>Connection and privacy</h2>
        <dl><div><dt>Mode</dt><dd>{IS_LIVE ? 'Live' : 'Demo'}</dd></div><div><dt>Upload limit</dt><dd>{MAX_UPLOAD_MB} MB</dd></div></dl>
        <p className="muted">{IS_LIVE ? 'Uploaded clips are private to your account and removed after analysis finishes.' : 'In demo mode no video leaves this device.'}</p>
        <ConfirmButton className="btn ghost" disabled={!history.length} question="Clear all search history?" onConfirm={() => void run(() => remove(), 'History cleared.')}>Clear search history</ConfirmButton>
      </div>
      <div className="actions"><button className="btn primary" onClick={() => void signOut()}>{user!.demo ? 'Exit demo' : 'Log out'}</button>{!user!.demo && <ConfirmButton className="btn danger" question="Permanently delete your account, history and clips?" onConfirm={deleteAccount}>Delete account</ConfirmButton>}</div>
    </div>
  );
}
