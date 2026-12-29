import React from 'react';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useList } from '../lib/useList';
import { isPages } from '../pages-version/api';
import { Booking, Order, branches, doctors, rs, showDay, showTime, statusStyle } from '../lib/hospital';
import { calendarLink, gmailLink, sendEmail } from '../lib/notify';
import { Page, main } from './Pages';
import { UserProfile } from '../types';

const link = 'font-semibold text-teal-700 underline';
const Badge = ({ s }: { s: Booking['status'] }) => <span className={`px-3 py-1 rounded-full text-sm font-semibold capitalize ${statusStyle[s]}`}>{s}</span>;

export default function Appointments({ user }: { user: UserProfile | null }) {
  const mine = (x: { userId: string }) => x.userId === user?.uid || (isPages && x.userId === 'anonymous');
  const visits = useList<Booking>('bookings').filter(mine).sort((a, b) => b.appointmentDate.localeCompare(a.appointmentDate));
  const orders = useList<Order>('orders').filter(mine).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const cancel = (b: Booking) => { if (window.confirm(`Cancel ${b.tokenNumber}?`)) { updateDoc(doc(db, 'bookings', b.id), { status: 'cancelled' }); sendEmail(b, 'cancelled'); } };
  return (
    <Page id="appointments" title="My appointments" text="Your visits, lab tests and pharmacy orders.">
      {visits.length === 0 && <div className="bg-white rounded-2xl p-8 text-center"><p>You have no visits yet.</p><a href="#book" className={`${main} mt-4`}>Book a visit</a></div>}
      <ul id="visits" className="grid gap-4">{visits.map((b) => {
        const d = doctors.find((x) => x.name === b.doctorName);
        const open = b.status === 'pending' || b.status === 'confirmed';
        return (
          <li key={b.id} className="bg-white rounded-2xl p-5"><div className="flex flex-wrap items-center gap-4">
            {d && <img src={d.photo(120, 120)} alt="" className="w-16 h-16 rounded-2xl object-cover bg-teal-100" />}
            <p className="grow min-w-48"><b className="block text-lg text-slate-900">{b.doctorName}</b>{showDay(b.appointmentDate)} {b.appointmentTime && `at ${showTime(b.appointmentTime)}`}<br /><span className="text-sm">{b.patientName}, {b.branchName}</span></p>
            <b className="text-xl text-teal-700">{b.tokenNumber}</b><Badge s={b.status} /></div>
            {open && <p className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap gap-x-5 gap-y-2"><a className={link} href={gmailLink(b)} target="_blank" rel="noreferrer">Gmail copy</a><a className={link} href={calendarLink(b)} target="_blank" rel="noreferrer">Google Calendar</a><a className={link} href={branches.find((x) => x.name === b.branchName)?.map} target="_blank" rel="noreferrer">Directions</a><button className="font-semibold text-red-700 underline" onClick={() => cancel(b)}>Cancel</button></p>}
          </li>);
      })}</ul>
      {orders.length > 0 && <h2 className="mt-10 mb-4 text-2xl font-bold text-slate-900">Lab tests and orders</h2>}
      <ul className="grid gap-3">{orders.map((o) => <li key={o.id} className="bg-white rounded-2xl p-5 flex flex-wrap items-center gap-4"><p className="grow min-w-48"><b className="block text-slate-900">{o.items}</b>{o.type === 'lab' ? 'Lab test' : 'Pharmacy pickup'}, {showDay(o.date)}, {o.branchName}</p><span>{rs(o.total)}</span><b className="text-teal-700">{o.tokenNumber}</b><Badge s={o.status} />{o.status === 'pending' && <button className="font-semibold text-red-700 underline" onClick={() => updateDoc(doc(db, 'orders', o.id), { status: 'cancelled' })}>Cancel</button>}</li>)}</ul>
    </Page>
  );
}
