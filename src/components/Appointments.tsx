import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, CalendarPlus, FlaskConical, MessageCircle, Pill } from 'lucide-react';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useList } from '../lib/useList';
import { isPages } from '../pages-version/api';
import { Booking, Order, branches, doctors, isoDay, photos, rs, showDay, showTime, statusStyle } from '../lib/hospital';
import { calendarLink, gmailLink, sendEmail } from '../lib/notify';
import { downloadSlip } from '../lib/slip';
import { bookDoctor, main } from './Pages';
import { Page, Panel, panel } from './Frame';
import { UserProfile } from '../types';

const link = 'font-semibold text-teal-700 underline';
const Badge = ({ s }: { s: Booking['status'] }) => <span className={`px-3 py-1 rounded-full text-sm font-semibold capitalize ${statusStyle[s]}`}>{s}</span>;

function Month({ marked }: { marked: string[] }) {
  const [m, setM] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); });
  const go = (n: number) => setM(new Date(m.getFullYear(), m.getMonth() + n, 1));
  const days = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate();
  return (
    <section className={`${panel} p-5`}><div className="flex items-center justify-between"><button aria-label="Previous month" onClick={() => go(-1)} className="w-10 h-10 grid place-items-center"><ArrowLeft className="w-5 h-5" /></button><h2 className="font-bold text-slate-900">{m.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}</h2><button aria-label="Next month" onClick={() => go(1)} className="w-10 h-10 grid place-items-center"><ArrowRight className="w-5 h-5" /></button></div>
      <div className="mt-3 grid grid-cols-7 gap-1 text-center">{['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map((x) => <span key={x} className="text-sm">{x}</span>)}{Array.from({ length: (m.getDay() + 6) % 7 }, (_, i) => <span key={'e' + i} />)}{Array.from({ length: days }, (_, i) => { const iso = isoDay(new Date(m.getFullYear(), m.getMonth(), i + 1)); return <span key={iso} className={`aspect-square grid place-items-center rounded-full ${marked.includes(iso) ? 'bg-teal-600 text-white font-bold' : iso === isoDay() ? 'border-2 border-ink font-bold text-slate-900' : 'bg-mist'}`}>{i + 1}</span>; })}</div>
      <p className="mt-3 text-sm">Green days have a visit. Today has a ring.</p></section>
  );
}

export default function Appointments({ user }: { user: UserProfile | null }) {
  const mine = (x: { userId: string }) => x.userId === user?.uid || (isPages && x.userId === 'anonymous');
  const visits = useList<Booking>('bookings').filter(mine).sort((a, b) => b.appointmentDate.localeCompare(a.appointmentDate));
  const orders = useList<Order>('orders').filter(mine).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const isOpen = (b: Booking) => (b.status === 'pending' || b.status === 'confirmed') && b.appointmentDate >= isoDay();
  const coming = visits.filter(isOpen).sort((a, b) => (a.appointmentDate + a.appointmentTime).localeCompare(b.appointmentDate + b.appointmentTime));
  const next = coming[0];
  const nextDoctor = doctors.find((x) => x.name === next?.doctorName);
  const nextBranch = branches.find((x) => x.name === next?.branchName);
  const cancel = (b: Booking) => { if (window.confirm(`Cancel ${b.tokenNumber}?`)) { updateDoc(doc(db, 'bookings', b.id), { status: 'cancelled' }); sendEmail(b, 'cancelled'); } };
  const seen = visits.map((v) => v.doctorName);
  return (
    <Page id="appointments" title="My appointments" text="Your visits, lab tests and pharmacy orders in one place." photo={photos.consult(1100, 600)} facts={[[coming.length, 'coming up'], [visits.filter((v) => v.status === 'completed').length, 'completed'], [orders.length, 'tests and orders']]}>
      <div className="grid xl:grid-cols-[1fr_22rem] gap-6 items-start *:min-w-0">
        <div className="grid gap-6">
          {next && nextDoctor && nextBranch ? (
            <section className="rounded-2xl overflow-hidden bg-ink text-white grid md:grid-cols-[12rem_1fr_1fr]"><img src={nextDoctor.photo(400, 460)} alt={nextDoctor.name} className="w-full h-56 md:h-full object-cover bg-slate-200" /><div className="p-6"><h2 className="font-semibold text-gold">Next visit</h2><p className="mt-1 font-display text-3xl">{next.doctorName}</p><p>{nextDoctor.role}</p><p className="mt-4 text-lg font-semibold">{showDay(next.appointmentDate)}<br />{showTime(next.appointmentTime)}</p><p className="mt-4">Token <b className="text-xl">{next.tokenNumber}</b></p></div><iframe title={`Map of ${nextBranch.name}`} src={nextBranch.embed} loading="lazy" className="w-full h-52 md:h-full border-0 bg-slate-300" /></section>
          ) : <section className={`${panel} p-8 text-center`}><h2 className="text-lg font-bold text-slate-900">No visit is coming up</h2><p>Choose a doctor below, or see all free times.</p><a href="#book" className={`${main} mt-4`}>Book a visit</a></section>}
          <Panel title="All visits">{visits.length === 0 && <p>Your visits will show here after you book.</p>}
            <ul id="visits" className="divide-y divide-slate-200">{visits.map((b) => {
              const d = doctors.find((x) => x.name === b.doctorName);
              return (
                <li key={b.id} className="py-4 first:pt-0 last:pb-0"><div className="flex flex-wrap items-center gap-4">
                  {d && <img src={d.photo(120, 120)} alt="" className="w-16 h-16 rounded-xl object-cover bg-slate-200" />}
                  <p className="grow min-w-48"><b className="block text-lg text-slate-900">{b.doctorName}</b>{d?.role}, {b.branchName}<br />{showDay(b.appointmentDate)} {b.appointmentTime && `at ${showTime(b.appointmentTime)}`}, for {b.patientName}</p>
                  <b className="text-xl text-teal-700">{b.tokenNumber}</b><Badge s={b.status} /></div>
                  <p className="mt-3 flex flex-wrap gap-x-5 gap-y-2"><button className={link} onClick={() => downloadSlip(b)}>Slip and invoice</button>{isOpen(b) && <><a className={link} href={gmailLink(b)} target="_blank" rel="noreferrer">Gmail copy</a><a className={link} href={calendarLink(b)} target="_blank" rel="noreferrer">Google Calendar</a><a className={link} href={branches.find((x) => x.name === b.branchName)?.map} target="_blank" rel="noreferrer">Directions</a><button className="cancel font-semibold text-red-700 underline" onClick={() => cancel(b)}>Cancel</button></>}</p>
                </li>);
            })}</ul></Panel>
          <Panel title="Lab tests and orders">{orders.length === 0 && <p>No tests or orders yet.</p>}
            <ul className="divide-y divide-slate-200">{orders.map((o) => <li key={o.id} className="py-3 flex flex-wrap items-center gap-4"><span className="w-11 h-11 rounded-xl bg-mist text-ink grid place-items-center">{o.type === 'lab' ? <FlaskConical /> : <Pill />}</span><p className="grow min-w-48"><b className="block text-slate-900">{o.items}</b>{o.type === 'lab' ? 'Lab test' : 'Pharmacy pickup'}, {showDay(o.date)}, {o.branchName}</p><b className="text-slate-900">{rs(o.total)}</b><b className="text-teal-700">{o.tokenNumber}</b><Badge s={o.status} />{o.status === 'pending' && <button className="font-semibold text-red-700 underline" onClick={() => updateDoc(doc(db, 'orders', o.id), { status: 'cancelled' })}>Cancel</button>}</li>)}</ul></Panel>
        </div>
        <div className="grid md:grid-cols-2 xl:grid-cols-1 gap-6">
          <Month marked={visits.filter((v) => v.status !== 'cancelled').map((v) => v.appointmentDate)} />
          <Panel title="Do more"><ul className="grid grid-cols-2 gap-3">{([[CalendarPlus, 'Book a visit', 'book'], [FlaskConical, 'Lab test', 'lab'], [Pill, 'Medicines', 'pharmacy'], [MessageCircle, 'Ask Aurora', 'chat']] as [any, string, string][]).map(([Icon, t, to]) => <li key={to}><a href={'#' + to} className="block rounded-xl bg-mist hover:bg-slate-200 p-4 font-semibold text-slate-900"><Icon className="mb-2 text-teal-700" />{t}</a></li>)}</ul></Panel>
          <Panel title="Doctors you may need" className="md:col-span-2 xl:col-span-1"><ul className="grid md:grid-cols-2 xl:grid-cols-1 gap-3">{doctors.filter((d) => !seen.includes(d.name)).slice(0, 3).map((d) => <li key={d.name} className="flex items-center gap-3"><img src={d.photo(120, 120)} alt="" className="w-14 h-14 rounded-full object-cover bg-slate-200" /><p className="grow leading-snug"><b className="block text-slate-900">{d.name}</b>{d.role}</p><button onClick={() => bookDoctor(d.name)} className={link}>Book</button></li>)}</ul></Panel>
        </div>
      </div>
    </Page>
  );
}
