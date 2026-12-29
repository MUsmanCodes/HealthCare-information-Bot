import React, { useState } from 'react';
import { Download } from 'lucide-react';
import { addDoc, collection } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useList } from '../lib/useList';
import { Booking, Doctor, addDays, branches, doctors, freeSlots, isoDay, newBooking, photos, showDay, showTime } from '../lib/hospital';
import { calendarLink, gmailLink, sendEmail } from '../lib/notify';
import { downloadSlip } from '../lib/slip';
import { UserProfile } from '../types';
import { Page, Panel, Steps, panel } from './Frame';
import { field, label, line, main, picked } from './Pages';

const h2 = 'text-lg font-bold text-slate-900';
export default function Book({ user }: { user: UserProfile | null }) {
  const taken = useList<Booking>('bookings');
  const openDays = (d: Doctor) => Array.from({ length: 21 }, (_, i) => addDays(i)).filter((x) => freeSlots(d, x, taken).length).slice(0, 7);
  const [form, setForm] = useState(() => { const d = doctors.find((x) => x.name === picked.name)!; return { name: user?.displayName || '', email: user?.email || '', doctor: d.name, date: openDays(d)[0] || '', time: '' }; });
  const [done, setDone] = useState<Omit<Booking, 'id'> | null>(null);
  const [mail, setMail] = useState('');
  const [error, setError] = useState('');
  const d = doctors.find((x) => x.name === form.doctor)!;
  const branch = branches.find((b) => b.name === d.branch)!;
  const slots = freeSlots(d, form.date, taken);
  const set = (k: string, v: string) => { setError(''); setForm({ ...form, [k]: v, ...(k === 'date' ? { time: '' } : {}), ...(k === 'doctor' ? { time: '', date: openDays(doctors.find((x) => x.name === v)!)[0] || '' } : {}) }); };
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!slots.includes(form.time)) return setError('Please choose a free time.');
    const b = newBooking(d, { patientName: form.name, email: form.email, appointmentDate: form.date, appointmentTime: form.time, userId: user?.uid || 'anonymous' });
    try { await addDoc(collection(db, 'bookings'), b); } catch { return setError('Your booking could not be saved. Please try again.'); }
    setDone(b);
    window.scrollTo(0, 0);
    setMail('Sending email...');
    const r = await sendEmail(b, 'booked');
    setMail(r === 'sent' ? `Email sent to ${b.email}.` : r === 'failed' ? 'The email could not be sent. Use the Gmail button to save a copy.' : 'Press Open in Gmail to send yourself a copy.');
  };
  const facts: [string | number, string][] = [[doctors.length, 'specialists'], [branches.length, 'branches'], ['30 min', 'per visit']];
  const summary = (
    <div className="grid gap-6"><aside className={`${panel} overflow-hidden`}><img src={d.photo(700, 460)} alt={d.name} className="w-full aspect-[3/2] object-cover bg-slate-200" /><div className="p-6"><b className="font-display font-normal text-2xl text-slate-900">{d.name}</b><p className="text-teal-700 font-semibold">{d.role}</p><p className="mt-1">{d.degree}, {d.years} years</p><p className="mt-2">{d.about}</p>
      <dl className="mt-4 divide-y divide-slate-200 border-y border-slate-200">{[['Day', form.date ? showDay(form.date) : 'Not chosen'], ['Time', showTime(form.time) || 'Not chosen'], ['Branch', d.branch], ['Fee', d.fee]].map(([k, v]) => <div key={k} className="py-2.5 flex justify-between gap-4"><dt>{k}</dt><dd className="font-bold text-slate-900 text-right">{v}</dd></div>)}</dl></div></aside>
      <section className={`${panel} overflow-hidden`}><iframe title={`Map of ${branch.name}`} src={branch.embed} loading="lazy" className="w-full h-52 border-0 bg-slate-200" /><p className="p-5"><b className="text-slate-900">{branch.name}</b><br />{branch.address}. <a href={branch.map} target="_blank" rel="noreferrer" className="font-semibold text-teal-700 underline">Get directions</a></p></section></div>
  );
  const extra = (
    <div className="mt-6 grid md:grid-cols-2 xl:grid-cols-3 gap-6">
      <Panel title="What happens next"><Steps items={[['Get your token', 'It shows here and in My Appointments.'], ['Save it', 'Keep the PDF, Gmail copy or calendar entry.'], ['Come 10 minutes early', 'Show the token at the counter and pay there.']]} /></Panel>
      <Panel title="Bring with you"><ul className="list-disc pl-5 grid gap-2.5"><li>CNIC, or B-Form for a child</li><li>Old prescriptions and test reports</li><li>The names of medicines you take now</li><li>A list of questions for the doctor</li></ul></Panel>
      <Panel title="Fee and payment" className="md:col-span-2 xl:col-span-1"><p>{d.name} charges <b className="text-slate-900">{d.fee}</b> for one visit.</p><ul className="mt-3 list-disc pl-5 grid gap-2"><li>Pay at the counter. Nothing is paid online.</li><li>Lab tests and medicines are separate.</li><li>Cancel any time before the visit.</li></ul></Panel>
    </div>
  );
  if (done) return (
    <Page id="book" title="Your visit is booked" text="Keep your token. You can cancel in My Appointments." photo={photos.booking(1100, 600)} facts={[[done.tokenNumber, 'your token'], [showTime(done.appointmentTime), showDay(done.appointmentDate)]]}>
      <div className="grid lg:grid-cols-[1.7fr_1fr] gap-6 items-start">
        <div role="status" className={`${panel} p-6 sm:p-8`}>
          <p className="font-semibold">Your token</p><p id="token" className="text-5xl font-bold text-teal-600">{done.tokenNumber}</p>
          <dl className="mt-6 grid sm:grid-cols-2 xl:grid-cols-3 gap-4">{[['Patient', done.patientName], ['Doctor', `${d.name}, ${d.role}`], ['Date', showDay(done.appointmentDate)], ['Time', showTime(done.appointmentTime)], ['Fee', d.fee], ['Branch', d.branch]].map(([k, v]) => <div key={k} className="rounded-xl bg-mist p-4"><dt className="text-sm">{k}</dt><dd className="font-bold text-slate-900">{v}</dd></div>)}</dl>
          <p id="mail-status" className="mt-6 p-4 rounded-xl bg-teal-50 text-teal-900">{mail}</p>
          <div className="mt-5 flex flex-wrap gap-3"><button onClick={() => downloadSlip(done)} className={main}><Download className="w-5 h-5" />Slip and invoice</button><a href={gmailLink(done)} target="_blank" rel="noreferrer" className={line}>Open in Gmail</a><a href={calendarLink(done)} target="_blank" rel="noreferrer" className={line}>Add to Google Calendar</a><a href={branch.map} target="_blank" rel="noreferrer" className={line}>Directions</a></div>
          <div className="mt-6 flex gap-6 font-semibold text-teal-700 underline"><a href="#appointments">My appointments</a><button onClick={() => { setDone(null); setForm({ ...form, time: '' }); }} className="underline">Book another</button></div>
          <p className="mt-6 text-sm">Demo hospital. This is not a real appointment.</p>
        </div>{summary}
      </div>{extra}
    </Page>
  );
  return (
    <Page id="book" title="Book a visit" text="Choose a doctor, a day and a free time. You get a token at once." photo={photos.booking(1100, 600)} facts={facts}>
      <div className="grid lg:grid-cols-[1.9fr_1fr] gap-6 items-start">
        <form onSubmit={submit} className={`${panel} p-5 sm:p-7 grid gap-7`}>
          <fieldset><legend className={h2}>1. Doctor</legend>
            <div className="mt-3 grid grid-cols-3 sm:grid-cols-4 xl:grid-cols-6 gap-3">{doctors.map((x) => <button type="button" key={x.name} aria-pressed={x === d} onClick={() => set('doctor', x.name)} className={`rounded-xl border-2 p-2 text-center text-sm leading-tight [overflow-wrap:anywhere] ${x === d ? 'border-teal-600 bg-teal-50' : 'border-slate-200 bg-white hover:border-slate-400'}`}><img src={x.photo(160, 160)} alt="" loading="lazy" className="w-16 h-16 mx-auto rounded-full object-cover bg-slate-200" /><b className="mt-2 block text-slate-900">{x.name.slice(4)}</b>{x.role}</button>)}</div>
            <label className={`${label} mt-4`}>Or choose from the list<select id="book-doctor" value={form.doctor} onChange={(e) => set('doctor', e.target.value)} className={field}>{doctors.map((x) => <option key={x.name} value={x.name}>{x.name}, {x.role}, {x.branch}</option>)}</select></label></fieldset>
          <fieldset><legend className={h2}>2. Day</legend>
            <div className="mt-3 flex flex-wrap items-end gap-2">{openDays(d).map((x) => { const [w, n, m] = showDay(x).replace(',', '').split(' '); return <button type="button" key={x} aria-pressed={x === form.date} onClick={() => set('date', x)} className={`w-18 py-2 rounded-xl border-2 text-center text-sm ${x === form.date ? 'bg-ink border-ink text-white' : 'border-slate-200 bg-white hover:border-slate-400'}`}>{w}<b className="block text-xl">{n}</b>{m}</button>; })}
              <label className={`${label} grow max-w-52`}>Another date<input id="book-date" type="date" required min={isoDay()} value={form.date} onChange={(e) => set('date', e.target.value)} className={field} /></label></div></fieldset>
          <fieldset><legend className={h2}>3. Time</legend>
            {!slots.length ? <p role="alert" className="mt-3 text-red-700">No free time on this day. {d.name} works {d.when}.</p> : <div className="mt-3 grid grid-cols-3 sm:grid-cols-5 gap-2">{slots.map((t) => <button type="button" key={t} aria-pressed={form.time === t} onClick={() => set('time', t)} className={`slot h-11 rounded-lg border-2 font-semibold ${form.time === t ? 'bg-teal-600 border-teal-600 text-white' : 'border-slate-200 bg-white text-slate-800 hover:border-teal-500'}`}>{showTime(t)}</button>)}</div>}</fieldset>
          <fieldset><legend className={h2}>4. Patient</legend><div className="mt-3 grid sm:grid-cols-2 gap-4"><label className={label}>Patient name<input id="book-name" required maxLength={40} value={form.name} onChange={(e) => set('name', e.target.value)} className={field} /></label><label className={label}>Gmail or other email<input id="book-email" type="email" required value={form.email} onChange={(e) => set('email', e.target.value)} placeholder="you@gmail.com" className={field} /></label></div></fieldset>
          {error && <p role="alert" className="text-red-700">{error}</p>}
          <button className={main}>Book appointment</button>
        </form>{summary}
      </div>{extra}
    </Page>
  );
}
