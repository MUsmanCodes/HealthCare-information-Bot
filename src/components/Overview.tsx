import React from 'react';
import { CalendarCheck, Clock, FlaskConical, Mail, Users, Wallet } from 'lucide-react';
import { Booking, Order, Status, branches, doctors, isoDay, rs, showTime, statusStyle } from '../lib/hospital';
import { SupportTicket } from '../types';
import { Panel } from './Frame';

const bar: Record<Status, string> = { pending: 'bg-amber-400', confirmed: 'bg-teal-600', completed: 'bg-slate-500', cancelled: 'bg-red-600' };
export default function Overview({ bookings, orders, patients, messages, children, open }: { bookings: Booking[]; orders: Order[]; patients: number; messages: SupportTicket[]; children: React.ReactNode; open: (tab: 'Orders and tests' | 'Messages') => void }) {
  const live = bookings.filter((b) => b.status !== 'cancelled');
  const today = live.filter((b) => b.appointmentDate === isoDay());
  const fee = (b: Booking) => doctors.find((d) => d.name === b.doctorName)?.price || 0;
  const earned = bookings.filter((b) => b.status === 'completed').reduce((a, b) => a + fee(b), 0) + orders.filter((o) => o.status === 'completed').reduce((a, o) => a + o.total, 0);
  const count = (d: string) => live.filter((b) => b.doctorName === d).length;
  const most = Math.max(1, ...doctors.map((d) => count(d.name)));
  const stats: [any, string, string | number][] = [[CalendarCheck, 'Visits today', today.length], [Clock, 'Waiting to confirm', bookings.filter((b) => b.status === 'pending').length], [FlaskConical, 'Open orders', orders.filter((o) => o.status === 'pending' || o.status === 'confirmed').length], [Users, 'Patients', patients], [Mail, 'Open messages', messages.filter((m) => m.status === 'open').length], [Wallet, 'Completed income', rs(earned)]];
  const more = 'mt-4 font-semibold text-teal-700 underline';
  return (
    <div className="grid gap-6 *:min-w-0">
      <ul className="grid grid-cols-2 md:grid-cols-3 2xl:grid-cols-6 gap-4">{stats.map(([Icon, name, n], i) => <li key={name} className={`rounded-2xl p-5 border ${i % 2 ? 'bg-white border-slate-300' : 'bg-ink text-white border-ink'}`}><Icon className={i % 2 ? 'text-teal-700' : 'text-gold'} /><b className={`mt-3 block text-3xl ${i % 2 ? 'text-slate-900' : ''}`}>{n}</b>{name}</li>)}</ul>
      <div className="grid 2xl:grid-cols-[2.2fr_1fr] gap-6 *:min-w-0">{children}
        <div className="grid md:grid-cols-2 2xl:grid-cols-1 gap-6"><Panel title="Visits by status"><div className="flex h-4 rounded-full overflow-hidden bg-slate-200">{(Object.keys(bar) as Status[]).map((s) => <span key={s} className={bar[s]} style={{ width: `${(bookings.filter((b) => b.status === s).length / Math.max(1, bookings.length)) * 100}%` }} />)}</div><ul className="mt-4 grid grid-cols-2 gap-2">{(Object.keys(bar) as Status[]).map((s) => <li key={s} className="flex items-center gap-2 capitalize"><span className={`w-3 h-3 rounded-full ${bar[s]}`} />{s}<b className="ml-auto text-slate-900">{bookings.filter((b) => b.status === s).length}</b></li>)}</ul></Panel>
          <Panel title="Today"><ul className="grid gap-2">{today.length === 0 && <li>No visits today.</li>}{today.map((b) => <li key={b.id} className="flex justify-between gap-3"><b className="text-slate-900">{showTime(b.appointmentTime)}</b><span className="text-right">{b.patientName}, {b.doctorName}</span></li>)}</ul><p className="mt-4 pt-3 border-t border-slate-200">{branches.map((x) => `${x.name}: ${live.filter((b) => b.branchName === x.name).length} visits`).join('. ')}.</p></Panel></div></div>
      <div className="grid lg:grid-cols-2 2xl:grid-cols-3 gap-6"><Panel title="Visits by doctor" className="lg:row-span-2 2xl:row-span-1">{doctors.map((d) => <div key={d.name} className="mt-3 grid grid-cols-[2.25rem_9.5rem_1fr_1.5rem] items-center gap-3"><img src={d.photo(90, 90)} alt="" className="w-9 h-9 rounded-full object-cover bg-slate-200" /><span className="truncate">{d.name}</span><span className="h-2.5 rounded-full bg-slate-200"><span className="block h-full rounded-full bg-teal-600" style={{ width: `${(count(d.name) / most) * 100}%` }} /></span><b className="text-slate-900">{count(d.name)}</b></div>)}</Panel>
        <Panel title="Latest orders"><ul className="divide-y divide-slate-200">{orders.slice(0, 7).map((o) => <li key={o.id} className="py-2.5 flex items-center gap-3"><p className="grow min-w-0"><b className="block text-slate-900">{o.name}</b><span className="block truncate">{o.items}</span></p><span className={`px-3 py-1 rounded-full text-sm font-semibold capitalize ${statusStyle[o.status]}`}>{o.status}</span></li>)}</ul><button onClick={() => open('Orders and tests')} className={more}>All orders</button></Panel>
        <Panel title="Latest messages"><ul className="divide-y divide-slate-200">{messages.slice(0, 6).map((m) => <li key={m.id} className="py-2.5"><b className="block text-slate-900 truncate">{m.email}</b><span className="line-clamp-2">{m.message}</span></li>)}</ul><button onClick={() => open('Messages')} className={more}>All messages</button></Panel></div>
    </div>
  );
}
