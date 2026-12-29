import React, { useEffect, useState } from 'react';
import { collection, doc, onSnapshot, updateDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { isPages } from '../pages-version/api';
import { Booking, doctors, showDay, statusStyle } from '../lib/hospital';
import { UserProfile } from '../types';

export default function Appointments({ user, onBook }: { user: UserProfile | null; onBook: () => void }) {
  const [list, setList] = useState<Booking[]>([]);
  useEffect(() => onSnapshot(collection(db, 'bookings'), (s: any) => {
    const rows: Booking[] = [];
    s.forEach((d: any) => rows.push({ id: d.id, ...d.data() }));
    setList(rows.filter((b) => b.userId === user?.uid || (isPages && b.userId === 'anonymous')).sort((a, b) => b.appointmentDate.localeCompare(a.appointmentDate)));
  }), [user]);
  return (
    <div id="appointments" className="min-h-dvh bg-teal-50 p-4 sm:p-8">
      <div className="max-w-4xl mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-3xl font-bold text-slate-900">My appointments</h1>
          <button onClick={onBook} className="h-11 px-6 rounded-full bg-teal-600 hover:bg-teal-700 text-white font-semibold">Book a visit</button>
        </div>
        {list.length === 0 && <p className="mt-8 bg-white rounded-2xl p-8 text-center">You have no appointments yet. Book a visit and your token will show here.</p>}
        <ul className="mt-8 grid gap-4">
          {list.map((b) => {
            const d = doctors.find((x) => x.name === b.doctorName);
            return (
              <li key={b.id} className="bg-white rounded-2xl p-4 sm:p-5 flex flex-wrap items-center gap-4">
                {d && <img src={d.photo(120, 120)} alt="" className="w-16 h-16 rounded-2xl object-cover bg-teal-100" />}
                <div className="grow min-w-48">
                  <p className="text-lg font-bold text-slate-900">{b.doctorName}</p>
                  <p>{showDay(b.appointmentDate)}{d && `, ${d.hours}`}</p>
                  <p className="text-sm">{b.patientName}, {b.branchName}</p>
                </div>
                <p className="text-xl font-bold text-teal-700">{b.tokenNumber}</p>
                <span className={`px-3 py-1 rounded-full text-sm font-semibold capitalize ${statusStyle[b.status]}`}>{b.status}</span>
                {(b.status === 'pending' || b.status === 'confirmed') && <button onClick={() => updateDoc(doc(db, 'bookings', b.id), { status: 'cancelled' })} className="text-red-700 font-semibold underline">Cancel</button>}
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
