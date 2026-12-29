import React, { useState } from 'react';
import { CalendarCheck, FlaskConical, LogOut, MessageCircle, Pill } from 'lucide-react';
import { apiFetch } from '../pages-version/api';
import { useList } from '../lib/useList';
import { Booking, Order, photos } from '../lib/hospital';
import { UserProfile } from '../types';
import { Page, Panel } from './Frame';
import { line, main } from './Pages';

export default function Account({ user, onAuthChange }: { user: UserProfile; onAuthChange: (u: UserProfile | null) => void }) {
  const [error, setError] = useState('');
  const visits = useList<Booking>('bookings').filter((b) => b.userId === user.uid);
  const orders = useList<Order>('orders').filter((b) => b.userId === user.uid);
  const leave = () => { localStorage.removeItem('healthcare_auth_token'); onAuthChange(null); window.location.hash = 'landing'; };
  const ask = async (path: string, body: object) => { const r = await apiFetch('/api/auth/' + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ uid: user.uid, ...body }) }); const d = await r.json(); if (!r.ok) setError(d.error); return r.ok ? d : null; };
  const plan = async () => { const d = await ask('update-premium', { isPremium: !user.isPremium }); if (d) onAuthChange(d.user); };
  const remove = async () => { if (window.confirm('Delete your account from this browser? This cannot be undone.') && (await ask('delete', {}))) leave(); };
  return (
    <Page id="profile" title={user.displayName} text={user.email} photo={photos.checkup(1100, 600)} facts={[[visits.length, 'visits'], [orders.length, 'tests and orders'], [user.isPremium ? 'Professional' : 'Free', 'plan']]}>
      {error && <p role="alert" className="mb-5 text-red-700">{error}</p>}
      <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-6">
        <Panel title="Account"><dl className="divide-y divide-slate-200">{[['Name', user.displayName], ['Email', user.email], ['Type', user.role === 'admin' ? 'Administrator' : 'Patient'], ['Member since', new Date(user.createdAt).toLocaleDateString('en-GB')]].map(([k, v]) => <div key={k} className="py-3 flex justify-between gap-4"><dt>{k}</dt><dd className="font-semibold text-slate-900 text-right break-all">{v}</dd></div>)}</dl><button id="logout-btn" onClick={leave} className={`${main} mt-5 w-full`}><LogOut className="w-5 h-5" />Sign out</button></Panel>
        <Panel title="Your plan"><p className="font-display text-3xl text-slate-900">{user.isPremium ? 'Professional' : 'Free'}</p><p className="mt-2">{user.isPremium ? 'Web search in AI answers and priority support are on.' : 'Chat, visits, lab tests and pharmacy orders are included. Professional adds web search in AI answers.'}</p><button onClick={plan} className={`${line} mt-5 w-full`}>{user.isPremium ? 'Go back to Free' : 'Try Professional'}</button><p className="mt-3 text-sm">Demo. No payment is taken. <a href="#pricing" className="underline">Compare plans</a></p></Panel>
        <Panel title="Open" className="md:col-span-2 xl:col-span-1"><ul className="grid grid-cols-2 gap-3">{([[CalendarCheck, 'My appointments', 'appointments'], [FlaskConical, 'Lab tests', 'lab'], [Pill, 'Pharmacy', 'pharmacy'], [MessageCircle, 'My chats', 'chat']] as [any, string, string][]).map(([Icon, t, to]) => <li key={to}><a href={'#' + to} className="block rounded-xl bg-mist hover:bg-slate-200 p-5 font-semibold text-slate-900"><Icon className="mb-2 text-teal-700" />{t}</a></li>)}</ul></Panel>
        <Panel title="Your data" className="md:col-span-2 xl:col-span-3"><p>Your account, visits, orders and chats are saved only in this browser. They do not show on another phone or computer.</p><button onClick={remove} className="mt-3 font-semibold text-red-700 underline">Delete my account</button></Panel>
      </div>
    </Page>
  );
}
