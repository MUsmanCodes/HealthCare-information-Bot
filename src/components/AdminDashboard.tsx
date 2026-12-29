import React, { useState } from 'react';
import { CalendarCheck, Clock, Mail, Search, Users } from 'lucide-react';
import { addDoc, collection, deleteDoc, doc, updateDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useList } from '../lib/useList';
import { sendEmail } from '../lib/notify';
import { Booking, Order, Status, doctors, freeSlots, isoDay, newBooking, rs, showDay, showTime, statusStyle } from '../lib/hospital';
import { SupportTicket, UserProfile } from '../types';

const tabs = ['Overview', 'Appointments', 'Orders and tests', 'Patients', 'Doctors', 'Messages'] as const;
const card = 'bg-white rounded-2xl border border-slate-200';
const small = 'px-3 h-9 rounded-full text-sm font-semibold';
const input = 'h-11 px-4 rounded-xl border border-slate-300 bg-white text-slate-900';

export default function AdminDashboard() {
  const [tab, setTab] = useState<(typeof tabs)[number]>('Overview');
  const [find, setFind] = useState('');
  const [status, setStatus] = useState('all');
  const [form, setForm] = useState({ name: '', doctor: doctors[0].name, date: '' });
  const [formError, setFormError] = useState('');
  const bookings = useList<Booking>('bookings').sort((a, b) => (a.appointmentDate + a.appointmentTime).localeCompare(b.appointmentDate + b.appointmentTime));
  const patients = useList<UserProfile & { id: string }>('users');
  const orders = useList<Order>('orders').sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const messages = useList<SupportTicket>('tickets').sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const today = isoDay();
  const live = bookings.filter((b) => b.status !== 'cancelled');
  const next = live.filter((b) => b.appointmentDate >= today && b.status !== 'completed');
  const has = (...t: (string | undefined)[]) => t.join(' ').toLowerCase().includes(find.toLowerCase());
  const setBooking = (b: Booking, s: Status) => { updateDoc(doc(db, 'bookings', b.id), { status: s }); if (s === 'confirmed' || s === 'cancelled') sendEmail(b, s); };
  const most = Math.max(1, ...doctors.map((d) => live.filter((b) => b.doctorName === d.name).length));

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    const d = doctors.find((x) => x.name === form.doctor)!;
    const time = freeSlots(d, form.date, bookings)[0];
    if (!time) return setFormError(`No free time on this day. ${d.name} works ${d.when}.`);
    await addDoc(collection(db, 'bookings'), { ...newBooking(d, { patientName: form.name, email: '', appointmentDate: form.date, appointmentTime: time, userId: 'desk' }), status: 'confirmed' });
    setForm({ ...form, name: '', date: '' });
    setFormError('');
  };

  const rows = (list: Booking[], empty: string) => (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[46rem] text-left text-[15px]">
        <thead className="text-sm text-slate-500"><tr>{['Token', 'Patient', 'Doctor', 'Date', 'Status', 'Action'].map((h) => <th key={h} className="px-5 py-3 font-semibold">{h}</th>)}</tr></thead>
        <tbody className="divide-y divide-slate-100">
          {list.length === 0 && <tr><td colSpan={6} className="px-5 py-10 text-center">{empty}</td></tr>}
          {list.map((b) => (
            <tr key={b.id}>
              <td className="px-5 py-3 font-bold text-teal-700 whitespace-nowrap">{b.tokenNumber}</td>
              <td className="px-5 py-3 font-semibold text-slate-900">{b.patientName}</td>
              <td className="px-5 py-3">{b.doctorName}</td>
              <td className="px-5 py-3 whitespace-nowrap">{showDay(b.appointmentDate)}<br />{showTime(b.appointmentTime)}</td>
              <td className="px-5 py-3"><span className={`px-3 py-1 rounded-full text-sm font-semibold capitalize ${statusStyle[b.status]}`}>{b.status}</span></td>
              <td className="px-5 py-3 whitespace-nowrap">
                {b.status === 'pending' && <button onClick={() => setBooking(b, 'confirmed')} className={`${small} bg-teal-600 hover:bg-teal-700 text-white mr-2`}>Confirm</button>}
                {b.status === 'confirmed' && <button onClick={() => setBooking(b, 'completed')} className={`${small} bg-teal-100 hover:bg-teal-200 text-teal-800 mr-2`}>Complete</button>}
                {(b.status === 'pending' || b.status === 'confirmed') && <button onClick={() => setBooking(b, 'cancelled')} className={`${small} text-red-700 hover:bg-red-50`}>Cancel</button>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  return (
    <div id="admin-dashboard" className="min-h-dvh bg-teal-50 p-4 sm:p-8">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-3xl font-bold text-slate-900">Hospital management</h1>
        <p className="mt-1">Records in this demo are samples, plus what is added in this browser.</p>
        <div className="mt-5 flex gap-1 overflow-x-auto border-b border-slate-300" role="tablist">
          {tabs.map((t) => <button key={t} role="tab" aria-selected={tab === t} onClick={() => { setTab(t); setFind(''); }} className={`px-4 py-3 font-semibold whitespace-nowrap border-b-3 ${tab === t ? 'border-teal-600 text-teal-800' : 'border-transparent text-slate-600 hover:text-teal-700'}`}>{t}</button>)}
        </div>

        {tab === 'Overview' && (
          <div className="mt-6 grid gap-5 *:min-w-0">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {([[CalendarCheck, 'Visits today', live.filter((b) => b.appointmentDate === today).length], [Clock, 'Waiting to confirm', bookings.filter((b) => b.status === 'pending').length], [Users, 'Patients', patients.length], [Mail, 'Open messages', messages.filter((m) => m.status === 'open').length]] as [any, string, number][]).map(([Icon, name, n], i) => (
                <div key={name} className={`rounded-2xl p-5 ${['bg-teal-500 text-white', 'bg-lime-300 text-teal-950', 'bg-white text-slate-900', 'bg-teal-900 text-white'][i]}`}><Icon className="w-6 h-6" /><p className="mt-5 text-4xl font-bold">{n}</p><p>{name}</p></div>
              ))}
            </div>
            <div className="grid 2xl:grid-cols-[18rem_1fr] gap-5 *:min-w-0">
              <div className={`${card} p-5`}>
                <h2 className="text-lg font-bold text-slate-900">Bookings by doctor</h2>
                {doctors.map((d) => { const n = live.filter((b) => b.doctorName === d.name).length; return <div key={d.name} className="mt-4"><p className="flex justify-between"><span>{d.name}</span><b className="text-slate-900">{n}</b></p><div className="mt-1.5 h-2.5 rounded-full bg-teal-100"><div className="h-full rounded-full bg-teal-500" style={{ width: `${(n / most) * 100}%` }} /></div></div>; })}
              </div>
              <div className={card}><h2 className="p-5 pb-2 text-lg font-bold text-slate-900">Coming up</h2>{rows(next.slice(0, 6), 'No visits are booked.')}</div>
            </div>
          </div>
        )}

        {tab === 'Appointments' && (
          <div className="mt-6 grid gap-5 *:min-w-0">
            <form onSubmit={add} className={`${card} p-5 flex flex-wrap items-end gap-3`}>
              <label className="grow text-sm font-semibold text-slate-700">Patient name<input id="desk-name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={`${input} mt-1 w-full`} /></label>
              <label className="grow text-sm font-semibold text-slate-700">Doctor<select id="desk-doctor" value={form.doctor} onChange={(e) => setForm({ ...form, doctor: e.target.value })} className={`${input} mt-1 w-full`}>{doctors.map((d) => <option key={d.name}>{d.name}</option>)}</select></label>
              <label className="grow text-sm font-semibold text-slate-700">Date<input id="desk-date" type="date" required min={today} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className={`${input} mt-1 w-full`} /></label>
              <button className="h-11 px-6 rounded-full bg-teal-600 hover:bg-teal-700 text-white font-semibold">Add appointment</button>
              {formError && <p role="alert" className="w-full text-red-700">{formError}</p>}
            </form>
            <div className={card}>
              <div className="p-5 flex flex-wrap gap-3">
                <label className="relative grow"><Search className="absolute left-3 top-3 w-5 h-5 text-slate-400" /><input aria-label="Search appointments" value={find} onChange={(e) => setFind(e.target.value)} placeholder="Search patient, doctor or token" className={`${input} pl-10 w-full`} /></label>
                <select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)} className={input}><option value="all">All statuses</option>{Object.keys(statusStyle).map((s) => <option key={s} value={s}>{s[0].toUpperCase() + s.slice(1)}</option>)}</select>
              </div>
              {rows(bookings.filter((b) => (status === 'all' || b.status === status) && has(b.patientName, b.doctorName, b.tokenNumber)), 'No appointments found.')}
            </div>
          </div>
        )}

        {tab === 'Orders and tests' && (
          <ul className="mt-6 grid gap-3">{orders.map((o) => (
            <li key={o.id} className={`${card} p-5 flex flex-wrap items-center gap-4`}>
              <b className="text-teal-700">{o.tokenNumber}</b><p className="grow min-w-48"><b className="block text-slate-900">{o.name}</b>{o.items}<br /><span className="text-sm">{o.type === 'lab' ? 'Lab test' : 'Pharmacy'}, {showDay(o.date)}, {o.branchName}</span></p><b className="text-slate-900">{rs(o.total)}</b>
              <select aria-label={`Status of ${o.tokenNumber}`} value={o.status} onChange={(e) => updateDoc(doc(db, 'orders', o.id), { status: e.target.value })} className={`h-10 px-3 rounded-full font-semibold capitalize ${statusStyle[o.status]}`}>{Object.keys(statusStyle).map((s) => <option key={s}>{s}</option>)}</select>
            </li>))}</ul>
        )}

        {tab === 'Patients' && (
          <div className={`${card} mt-6`}>
            <div className="p-5"><input aria-label="Search patients" value={find} onChange={(e) => setFind(e.target.value)} placeholder="Search name or email" className={`${input} w-full`} /></div>
            <ul className="divide-y divide-slate-100">
              {patients.filter((p) => has(p.displayName, p.email)).map((p) => (
                <li key={p.id} className="px-5 py-4 flex flex-wrap items-center gap-x-6 gap-y-2">
                  <span className="grow min-w-48"><b className="block text-slate-900">{p.displayName}</b>{p.email}</span>
                  <span>{bookings.filter((b) => b.userId === p.id).length} visits</span><span>{p.apiUsageCount || 0} questions</span>
                  <button onClick={() => updateDoc(doc(db, 'users', p.id), { isPremium: !p.isPremium })} className={`${small} ${p.isPremium ? 'bg-lime-300 text-teal-950' : 'bg-slate-100 text-slate-700'}`}>{p.isPremium ? 'Professional' : 'Free'}</button>
                </li>
              ))}
              {patients.length === 0 && <li className="p-10 text-center">No patients have signed up yet.</li>}
            </ul>
          </div>
        )}

        {tab === 'Doctors' && (
          <div className="mt-6 grid sm:grid-cols-2 gap-5">
            {doctors.map((d) => (
              <div key={d.name} className={`${card} p-5 flex gap-5`}>
                <img src={d.photo(200, 240)} alt={d.name} className="w-24 h-28 rounded-2xl object-cover bg-teal-100" />
                <div><h2 className="text-lg font-bold text-slate-900">{d.name}</h2><p className="text-teal-700 font-semibold">{d.role}</p><p className="mt-1">{d.when}, {d.hours}<br />{d.branch}, {d.fee}</p><p className="mt-1 font-semibold text-slate-900">Upcoming visits: {next.filter((b) => b.doctorName === d.name).length}</p></div>
              </div>
            ))}
          </div>
        )}

        {tab === 'Messages' && (
          <ul className="mt-6 grid gap-4">
            {messages.length === 0 && <li className={`${card} p-10 text-center`}>No messages yet.</li>}
            {messages.map((m) => (
              <li key={m.id} className={`${card} p-5`}>
                <p className="flex flex-wrap justify-between gap-2"><b className="text-slate-900">{m.email}</b><span>{new Date(m.createdAt).toLocaleString('en-GB')}</span></p>
                <p className="mt-2 whitespace-pre-wrap">{m.message}</p>
                <div className="mt-3 flex gap-2">
                  <button onClick={() => updateDoc(doc(db, 'tickets', m.id), { status: m.status === 'open' ? 'closed' : 'open' })} className={`${small} bg-teal-100 text-teal-800`}>{m.status === 'open' ? 'Mark as done' : 'Open again'}</button>
                  <button onClick={() => { if (window.confirm('Delete this message?')) deleteDoc(doc(db, 'tickets', m.id)); }} className={`${small} text-red-700`}>Delete</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
