import React, { useState } from 'react';
import { doc, setDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { apiFetch } from '../pages-version/api';
import { UserProfile } from '../types';
import { Logo } from './Media';

const field = 'mt-1 w-full h-11 px-4 rounded-lg border border-slate-400 bg-white text-slate-900 text-base';
const label = 'block text-sm font-semibold text-slate-700';

// First screen of the website. Nothing else opens until the visitor signs in.
export default function Login({ onAuthChange }: { onAuthChange: (u: UserProfile) => void }) {
  const [isNew, setIsNew] = useState(false);
  const [form, setForm] = useState({ displayName: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const enter = async (path: 'login' | 'signup', body: object) => {
    setError('');
    setBusy(true);
    const res = await apiFetch('/api/auth/' + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const data = await res.json();
    setBusy(false);
    if (!res.ok) return setError(data.error);
    if (path === 'signup') await setDoc(doc(db, 'users', data.user.uid), data.user);
    localStorage.setItem('healthcare_auth_token', data.token);
    onAuthChange(data.user);
  };
  const submit = (e: React.FormEvent) => { e.preventDefault(); enter(isNew ? 'signup' : 'login', isNew ? { ...form, uid: 'user_' + crypto.randomUUID() } : form); };
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value });
  return (
    <main id="login" className="relative min-h-dvh grid place-items-center px-4 py-8 bg-ink overflow-hidden">
      <img src="media/medicines.webp" alt="" className="drift absolute inset-0 w-full h-full object-cover" />
      <div className="absolute inset-0 bg-radial from-ink/80 to-ink/10" />
      <div className="relative w-full max-w-md text-center">
        <h1><Logo big /></h1>
        <p className="mt-2 mb-5 text-cream">Doctors, medicines, lab tests and health answers</p>
        <form onSubmit={submit} className="rounded-2xl bg-cream p-6 sm:p-7 grid gap-4 text-left text-slate-700">
          <div className="grid grid-cols-2 rounded-lg bg-ink/10 p-1">{['Sign in', 'Sign up'].map((t, i) => <button type="button" key={t} aria-pressed={isNew === !!i} onClick={() => { setIsNew(!!i); setError(''); }} className={`h-10 rounded-md font-semibold ${isNew === !!i ? 'bg-ink text-cream' : 'text-ink'}`}>{t}</button>)}</div>
          {isNew && <label className={label}>Full name<input id="login-name" required maxLength={40} autoComplete="name" value={form.displayName} onChange={set('displayName')} className={field} /></label>}
          <label className={label}>Email<input id="login-email" type="email" required autoComplete="email" value={form.email} onChange={set('email')} className={field} /></label>
          <label className={label}>Password<input id="login-password" type="password" required minLength={6} autoComplete={isNew ? 'new-password' : 'current-password'} value={form.password} onChange={set('password')} className={field} /></label>
          {error && <p role="alert" className="text-red-800">{error}</p>}
          <button disabled={busy} className="h-12 rounded-lg bg-teal-600 hover:bg-teal-700 disabled:opacity-60 text-white font-semibold">{busy ? 'Please wait...' : isNew ? 'Create account' : 'Sign in'}</button>
          {isNew ? <p className="text-sm">Your account is saved only in this browser. Choose a new password, not your Gmail password.</p>
            : <div className="grid grid-cols-2 gap-3">{[['Demo patient', 'patient@demo.pk'], ['Demo admin', 'admin@demo.pk']].map(([t, email]) => <button type="button" key={t} disabled={busy} onClick={() => enter('login', { email, password: 'demo1234' })} className="h-11 rounded-lg border border-ink text-ink font-semibold hover:bg-ink/10">{t}</button>)}</div>}
        </form>
      </div>
    </main>
  );
}
