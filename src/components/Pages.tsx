import React, { useEffect, useState } from 'react';
import { ArrowRight, Baby, Bone, Brain, CalendarPlus, Check, Clock, Ear, Eye, FlaskConical, HeartHandshake, HeartPulse, MapPin, MessageCircle, Minus, Navigation, Phone, Pill, Plus, Salad, Search, Smile, Sparkles, Star, Stethoscope, UserRound } from 'lucide-react';
import { addDoc, collection } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useList } from '../lib/useList';
import { Booking, Doctor, Order, Review, branches, doctors, freeSlots, isoDay, labTests, medicines, newBooking, newToken, photos, rs, showDay, showTime } from '../lib/hospital';
import { calendarLink, gmailLink, sendEmail } from '../lib/notify';
import { ActiveTab, UserProfile } from '../types';
import { Clip, medicineImage } from './Media';

type User = UserProfile | null;
export const btn = 'inline-flex items-center justify-center gap-2 h-12 px-6 rounded-lg font-semibold';
export const main = `${btn} bg-teal-600 hover:bg-teal-700 text-white disabled:bg-slate-300`;
export const line = `${btn} border-2 border-teal-600 text-teal-800 hover:bg-teal-50`;
const field = 'mt-1.5 w-full h-12 px-4 rounded-xl border border-slate-300 bg-white text-slate-900 text-base';
const label = 'block text-sm font-semibold text-slate-700';
const card = 'bg-white text-slate-600 rounded-2xl border border-slate-200';
export const deptIcons = [HeartPulse, Baby, Brain, Stethoscope, UserRound, Smile, Bone, Sparkles, Ear, Eye, Salad, HeartHandshake];

export const Page = ({ id, title, text, film, children }: { id: string; title: string; text?: string; film?: string; children: React.ReactNode }) => (
  <div id={`page-${id}`} className="min-h-[calc(100dvh-4rem)] bg-cream text-base text-slate-600"><div className={`relative overflow-hidden bg-pine text-cream text-center px-4 ${film ? 'py-20 sm:py-24' : 'py-10 sm:py-12'}`}>{film && <><Clip name={film} label={title} className="absolute inset-0 w-full h-full object-cover" /><span className="absolute inset-0 bg-ink/60" /></>}<h1 className="relative font-display text-4xl sm:text-5xl">{title}</h1>{text && <p className="relative mt-3 mx-auto max-w-2xl text-balance">{text}</p>}</div><div className="max-w-6xl mx-auto px-4 sm:px-8 py-8 sm:py-10">{children}</div></div>
);
export const Stars = ({ n }: { n: number }) => <span className="inline-flex" role="img" aria-label={`${n} out of 5 stars`}>{[1, 2, 3, 4, 5].map((i) => <Star key={i} className={`w-5 h-5 ${i <= Math.round(n) ? 'fill-amber-400 text-amber-400' : 'text-slate-300'}`} />)}</span>;
const average = (r: Review[]) => (r.length ? r.reduce((a, x) => a + x.rating, 0) / r.length : 0);

// The doctor picked on another page is kept here for the booking form.
let picked = doctors[0].name;
export const bookDoctor = (name: string) => { picked = name; window.location.hash = 'book'; };

export function DoctorCard({ d }: { d: Doctor }) {
  const i = doctors.indexOf(d);
  const Icon = deptIcons[i];
  const mine = useList<Review>('reviews').filter((r) => r.doctor === d.name);
  return (
    <article className={`relative overflow-hidden rounded-2xl border-2 bg-white flex flex-col ${i % 2 ? 'border-amber-400' : 'border-teal-500'}`}>
      <img src={d.photo(500, 460)} alt={`${d.name}, ${d.role}`} loading="lazy" className="w-full aspect-[1/0.92] object-cover bg-teal-100" />
      <span className={`absolute left-0 top-0 w-24 h-24 [clip-path:polygon(0_0,100%_0,0_100%)] ${i % 2 ? 'bg-amber-400 text-teal-950' : 'bg-teal-500 text-white'}`}><Icon className="m-3 w-8 h-8" /></span>
      <div className="p-5 flex flex-col grow">
        <h3 className="text-lg font-bold text-slate-900">{d.name}</h3><p className="text-teal-700 font-semibold">{d.role}</p>
        <p className="mt-1 text-sm">{d.degree}, {d.years} years</p>
        <p className="mt-2 text-[15px]">{d.about}</p>
        <p className="mt-2 text-[15px]"><b>{d.when}</b><br />{d.hours}, {d.branch}</p>
        {mine.length > 0 && <a href="#reviews" className="mt-2 flex items-center gap-2 text-sm underline"><Stars n={average(mine)} />{mine.length} review{mine.length > 1 ? 's' : ''}</a>}
        <div className="mt-auto pt-4 flex items-center justify-between"><b className="text-lg text-slate-900">{d.fee}</b><button onClick={() => bookDoctor(d.name)} className={main}>Book</button></div>
      </div>
    </article>
  );
}

export function Doctors() {
  const [role, setRole] = useState('');
  const [branch, setBranch] = useState('');
  const [q, setQ] = useState('');
  const shown = doctors.filter((d) => (!role || d.role === role) && (!branch || d.branch === branch) && (d.name + d.role + d.dept + d.about).toLowerCase().includes(q.toLowerCase()));
  return (
    <Page id="doctors" title="Our doctors" text="Search by name, problem, specialty or branch." film="care">
      <div className={`${card} p-5 grid sm:grid-cols-3 gap-4`}>
        <label className={label}>Name or problem<input id="doc-q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="e.g. migraine" className={field} /></label>
        <label className={label}>Specialty<select id="doc-role" value={role} onChange={(e) => setRole(e.target.value)} className={field}><option value="">Any specialty</option>{doctors.map((d) => <option key={d.role}>{d.role}</option>)}</select></label>
        <label className={label}>Branch<select id="doc-branch" value={branch} onChange={(e) => setBranch(e.target.value)} className={field}><option value="">Any branch</option>{branches.map((b) => <option key={b.name}>{b.name}</option>)}</select></label>
      </div>
      {shown.length === 0 && <p className={`${card} mt-6 p-8 text-center`}>No doctor matches. Try another word, specialty or branch.</p>}
      <div className="mt-6 grid sm:grid-cols-2 xl:grid-cols-3 gap-5">{shown.map((d) => <DoctorCard key={d.name} d={d} />)}</div>
    </Page>
  );
}

const services: [any, string, string, ActiveTab][] = [
  [MessageCircle, 'Ask Aurora', 'Chat about symptoms, medicines and timings.', 'chat'], [Stethoscope, 'Doctor specialists', `${doctors.length} specialists with timings and fees.`, 'doctors'],
  [MapPin, 'Two branches', 'Islamabad E-11 and Wah Cantt, with live map.', 'branches'], [Pill, 'Pharmacy', 'Search medicines and order for pickup.', 'pharmacy'],
  [FlaskConical, 'Lab tests', 'Blood tests, ECG and X-ray with preparation.', 'lab'], [CalendarPlus, 'Book a visit', 'Choose a doctor, day and time.', 'book'],
];
export const ServiceCards = () => (
  <ul className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">{services.map(([Icon, t, x, tab]) => (
    <li key={tab}><a href={'#' + tab} className="group h-full flex gap-4 p-5 rounded-2xl bg-white text-slate-600 border-2 border-teal-100 hover:border-teal-500"><span className="w-14 h-14 shrink-0 rounded-full bg-teal-100 text-teal-700 grid place-items-center"><Icon className="w-7 h-7" /></span><span><b className="flex items-center gap-2 text-lg text-slate-900">{t}<ArrowRight className="w-5 h-5 text-teal-600 transition-transform group-hover:translate-x-1" /></b>{x}</span></a></li>))}</ul>
);
export const Services = () => (
  <Page id="services" title="Services" text="Open any service to use it.">
    <ServiceCards />
    <h2 className="mt-12 text-2xl font-bold text-slate-900">Departments</h2>
    <div className="mt-5 grid sm:grid-cols-2 xl:grid-cols-3 gap-4">{doctors.map((d, i) => { const Icon = deptIcons[i]; return <button key={d.dept} onClick={() => bookDoctor(d.name)} className={`${card} p-5 text-left hover:border-teal-500`}><Icon className="w-8 h-8 text-teal-600" /><b className="mt-3 block text-lg text-slate-900">{d.dept}</b><span className="block">{d.about}</span><span className="mt-2 block font-semibold text-teal-700">{d.name}, {d.fee}</span></button>; })}</div>
  </Page>
);

export function Book({ user }: { user: User }) {
  const [form, setForm] = useState({ name: user?.displayName || '', email: user?.email || '', doctor: picked, date: '', time: '' });
  const [done, setDone] = useState<Omit<Booking, 'id'> | null>(null);
  const [mail, setMail] = useState('');
  const [error, setError] = useState('');
  const taken = useList<Booking>('bookings');
  const d = doctors.find((x) => x.name === form.doctor)!;
  const slots = freeSlots(d, form.date, taken);
  const set = (k: string, v: string) => { setError(''); setForm({ ...form, [k]: v, ...(k === 'doctor' || k === 'date' ? { time: '' } : {}) }); };
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!slots.includes(form.time)) return setError('Please choose a free time.');
    const b = newBooking(d, { patientName: form.name, email: form.email, appointmentDate: form.date, appointmentTime: form.time, userId: user?.uid || 'anonymous' });
    try { await addDoc(collection(db, 'bookings'), b); } catch { return setError('Your booking could not be saved. Please try again.'); }
    setDone(b);
    setMail('Sending email...');
    const r = await sendEmail(b, 'booked');
    setMail(r === 'sent' ? `Email sent to ${b.email}.` : r === 'failed' ? 'The email could not be sent. Use the Gmail button to save a copy.' : 'Automatic email is not set up yet. Use the Gmail button to send yourself a copy.');
  };
  if (done) return (
    <Page id="book" title="Your visit is booked">
      <div role="status" className={`${card} max-w-2xl p-6 sm:p-8`}>
        <p className="font-semibold">Your token</p><p id="token" className="text-5xl font-bold text-teal-600">{done.tokenNumber}</p>
        <dl className="mt-6 grid sm:grid-cols-2 gap-4">{[['Patient', done.patientName], ['Doctor', `${d.name}, ${d.role}`], ['Date', showDay(done.appointmentDate)], ['Time', showTime(done.appointmentTime)], ['Fee', d.fee], ['Branch', d.branch]].map(([k, v]) => <div key={k}><dt className="text-sm">{k}</dt><dd className="font-bold text-slate-900">{v}</dd></div>)}</dl>
        <p id="mail-status" className="mt-6 p-4 rounded-xl bg-teal-50 text-teal-900">{mail}</p>
        <div className="mt-5 flex flex-wrap gap-3"><a href={gmailLink(done)} target="_blank" rel="noreferrer" className={main}>Open in Gmail</a><a href={calendarLink(done)} target="_blank" rel="noreferrer" className={line}>Add to Google Calendar</a><a href={branches.find((b) => b.name === d.branch)!.map} target="_blank" rel="noreferrer" className={line}>Directions</a></div>
        <div className="mt-5 flex gap-6 font-semibold text-teal-700 underline"><a href="#appointments">My appointments</a><button onClick={() => { setDone(null); setForm({ ...form, date: '', time: '' }); }} className="underline">Book another</button></div>
        <p className="mt-6 text-sm">Demo hospital. This is not a real appointment.</p>
      </div>
    </Page>
  );
  return (
    <Page id="book" title="Book a visit" text="Choose a doctor, a day and a free time.">
      <div className="grid lg:grid-cols-[1.4fr_1fr] gap-6 items-start">
        <form onSubmit={submit} className={`${card} p-6 sm:p-8 grid sm:grid-cols-2 gap-5`}>
          <label className={label}>Patient name<input id="book-name" required maxLength={40} value={form.name} onChange={(e) => set('name', e.target.value)} className={field} /></label>
          <label className={label}>Gmail or other email<input id="book-email" type="email" required value={form.email} onChange={(e) => set('email', e.target.value)} placeholder="you@gmail.com" className={field} /></label>
          <label className={label}>Doctor<select id="book-doctor" value={form.doctor} onChange={(e) => set('doctor', e.target.value)} className={field}>{doctors.map((x) => <option key={x.name} value={x.name}>{x.name}, {x.role}</option>)}</select></label>
          <label className={label}>Date<input id="book-date" type="date" required min={isoDay()} value={form.date} onChange={(e) => set('date', e.target.value)} className={field} /></label>
          <fieldset className="sm:col-span-2"><legend className={label}>Time</legend>
            {!form.date ? <p className="mt-2">Choose a date first. {d.name} works {d.when}.</p> : !slots.length ? <p role="alert" className="mt-2 text-red-700">No free time on this day. {d.name} works {d.when}.</p>
              : <div className="mt-2 flex flex-wrap gap-2">{slots.map((t) => <button type="button" key={t} aria-pressed={form.time === t} onClick={() => set('time', t)} className={`slot h-11 px-4 rounded-lg border-2 font-semibold ${form.time === t ? 'bg-teal-600 border-teal-600 text-white' : 'border-teal-200 text-teal-800 hover:border-teal-500'}`}>{showTime(t)}</button>)}</div>}
          </fieldset>
          {error && <p role="alert" className="sm:col-span-2 text-red-700">{error}</p>}
          <button className={`${main} sm:col-span-2`}>Book appointment</button>
        </form>
        <div className={`${card} overflow-hidden`}><img src={d.photo(700, 520)} alt={d.name} className="w-full aspect-[4/3] object-cover bg-teal-100" /><div className="p-6"><b className="text-xl text-slate-900">{d.name}</b><p className="text-teal-700 font-semibold">{d.role}</p><p className="mt-2">{d.about}</p><p className="mt-3">{d.when}<br />{d.hours}<br />{d.branch}</p><p className="mt-3 text-xl font-bold text-slate-900">{d.fee}</p></div></div>
      </div>
    </Page>
  );
}

export function Pharmacy({ user }: { user: User }) {
  const [q, setQ] = useState('');
  const [kind, setKind] = useState('');
  const [cart, setCart] = useState<Record<string, number>>({});
  const [form, setForm] = useState({ name: user?.displayName || '', branch: branches[0].name });
  const [token, setToken] = useState('');
  const add = (n: string, by: number) => { setToken(''); setCart((c) => ({ ...c, [n]: Math.min(10, Math.max(0, (c[n] || 0) + by)) })); };
  const items = medicines.filter((m) => cart[m.name] > 0);
  const total = items.reduce((a, m) => a + m.price * cart[m.name], 0);
  const shown = medicines.filter((m) => (!kind || m.kind === kind) && (m.name + m.kind).toLowerCase().includes(q.toLowerCase()));
  const order = async (e: React.FormEvent) => {
    e.preventDefault();
    const o: Omit<Order, 'id'> = { type: 'pharmacy', name: form.name, email: user?.email || '', items: items.map((m) => `${m.name} x${cart[m.name]}`).join(', '), total, branchName: form.branch, date: isoDay(), tokenNumber: newToken('MED'), userId: user?.uid || 'anonymous', createdAt: new Date().toISOString(), status: 'pending' };
    await addDoc(collection(db, 'orders'), o);
    setCart({});
    setToken(o.tokenNumber);
  };
  return (
    <Page id="pharmacy" film="tablets" title="Pharmacy" text="Order for pickup at a branch. Medicines marked Prescription are given only at the counter with your doctor's slip.">
      <div className="grid lg:grid-cols-[1.7fr_1fr] gap-6 items-start">
        <div>
          <div className="flex flex-wrap gap-3"><label className="relative grow"><Search className="absolute left-3 top-3.5 w-5 h-5 text-slate-400" /><input id="med-q" aria-label="Search medicines" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search medicines" className={`${field} mt-0 pl-11`} /></label><select aria-label="Type" value={kind} onChange={(e) => setKind(e.target.value)} className={`${field} mt-0 w-auto`}><option value="">All types</option>{[...new Set(medicines.map((m) => m.kind))].map((k) => <option key={k}>{k}</option>)}</select></div>
          <ul className="mt-4 grid sm:grid-cols-2 gap-3">{shown.map((m) => (
            <li key={m.name} className={`${card} p-4 flex flex-wrap items-center justify-between gap-3`}><span className="group block w-full rounded-xl bg-cream perspective-near"><img src={medicineImage(m.name)} alt={m.name} loading="lazy" className="float3d mx-auto h-48 object-contain p-3" /></span><span><b className="block text-slate-900">{m.name}</b>{m.kind}, {rs(m.price)}</span>
              {m.rx ? <span className="px-3 py-1 rounded-full bg-amber-100 text-amber-900 text-sm font-semibold">Prescription</span> : cart[m.name] ? <span className="flex items-center gap-2"><button aria-label={`Remove ${m.name}`} onClick={() => add(m.name, -1)} className="w-10 h-10 rounded-lg bg-teal-100 text-teal-800 grid place-items-center"><Minus className="w-4 h-4" /></button><b className="w-5 text-center">{cart[m.name]}</b><button aria-label={`Add ${m.name}`} onClick={() => add(m.name, 1)} className="w-10 h-10 rounded-lg bg-teal-100 text-teal-800 grid place-items-center"><Plus className="w-4 h-4" /></button></span> : <button onClick={() => add(m.name, 1)} className="h-10 px-4 rounded-lg bg-teal-600 hover:bg-teal-700 text-white font-semibold">Add</button>}</li>))}
            {!shown.length && <li className={`${card} p-6`}>No medicine found.</li>}</ul>
        </div>
        <form onSubmit={order} className={`${card} p-6 grid gap-4 lg:sticky lg:top-26`}>
          <h2 className="text-xl font-bold text-slate-900">Your order</h2>
          {token && <p role="status" className="p-4 rounded-xl bg-teal-100 text-teal-900">Order placed. Token <b>{token}</b>. See it in <a href="#appointments" className="underline font-semibold">My Appointments</a>.</p>}
          {items.length ? items.map((m) => <p key={m.name} className="flex justify-between gap-3"><span>{m.name} x{cart[m.name]}</span><b className="text-slate-900">{rs(m.price * cart[m.name])}</b></p>) : !token && <p>Add medicines from the list.</p>}
          {items.length > 0 && <><p className="flex justify-between text-lg font-bold text-slate-900 border-t border-slate-200 pt-3"><span>Total</span><span>{rs(total)}</span></p>
            <label className={label}>Name<input id="med-name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={field} /></label><label className={label}>Pickup branch<select value={form.branch} onChange={(e) => setForm({ ...form, branch: e.target.value })} className={field}>{branches.map((b) => <option key={b.name}>{b.name}</option>)}</select></label><button className={main}>Place order</button></>}
          <p className="text-sm">Pay at pickup. Demo prices.</p>
        </form>
      </div>
    </Page>
  );
}

export function Lab({ user }: { user: User }) {
  const [form, setForm] = useState({ test: labTests[0].name, name: user?.displayName || '', date: '', branch: branches[0].name });
  const [token, setToken] = useState('');
  const t = labTests.find((x) => x.name === form.test)!;
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const o: Omit<Order, 'id'> = { type: 'lab', name: form.name, email: user?.email || '', items: t.name, total: t.price, branchName: form.branch, date: form.date, tokenNumber: newToken('LAB'), userId: user?.uid || 'anonymous', createdAt: new Date().toISOString(), status: 'pending' };
    await addDoc(collection(db, 'orders'), o);
    setToken(o.tokenNumber);
  };
  return (
    <Page id="lab" film="scan" title="Lab tests" text="See the price and how to prepare, then book a day.">
      <div className="grid lg:grid-cols-[1.7fr_1fr] gap-6 items-start">
        <ul className="grid sm:grid-cols-2 gap-3">{labTests.map((x) => <li key={x.name}><button aria-pressed={x.name === form.test} onClick={() => { setToken(''); setForm({ ...form, test: x.name }); document.getElementById('lab-form')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }} className={`w-full h-full text-left p-4 rounded-2xl border-2 bg-white ${x.name === form.test ? 'border-teal-600' : 'border-slate-200 hover:border-teal-300'}`}><b className="flex justify-between gap-3 text-slate-900"><span>{x.name}</span><span className="whitespace-nowrap">{rs(x.price)}</span></b><span className="block mt-1">{x.prep}</span><span className="text-sm">Report: {x.ready}</span></button></li>)}</ul>
        <form id="lab-form" onSubmit={submit} className={`${card} p-6 grid gap-4 lg:sticky lg:top-26`}>
          <h2 className="text-xl font-bold text-slate-900">{t.name}</h2><p>{t.prep}. Report: {t.ready.toLowerCase()}. <b className="text-slate-900">{rs(t.price)}</b></p>
          {token ? <p role="status" className="p-4 rounded-xl bg-teal-100 text-teal-900">Test booked for {showDay(form.date)}. Token <b>{token}</b>. See it in <a href="#appointments" className="underline font-semibold">My Appointments</a>.</p> : <>
            <label className={label}>Patient name<input id="lab-name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={field} /></label><label className={label}>Date<input id="lab-date" type="date" required min={isoDay()} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className={field} /></label><label className={label}>Branch<select value={form.branch} onChange={(e) => setForm({ ...form, branch: e.target.value })} className={field}>{branches.map((b) => <option key={b.name}>{b.name}</option>)}</select></label><button className={main}>Book test</button></>}
        </form>
      </div>
    </Page>
  );
}

export function Branches() {
  const [km, setKm] = useState<number[]>([]);
  const [note, setNote] = useState('');
  const locate = () => {
    setNote('Finding your location...');
    if (!navigator.geolocation) return setNote('Location is not available in this browser.');
    navigator.geolocation.getCurrentPosition(({ coords: c }) => {
      const r = Math.PI / 180;
      setKm(branches.map((b) => { const h = Math.sin(((b.lat - c.latitude) * r) / 2) ** 2 + Math.cos(b.lat * r) * Math.cos(c.latitude * r) * Math.sin(((b.lng - c.longitude) * r) / 2) ** 2; return 12742 * Math.asin(Math.sqrt(h)); }));
      setNote('');
    }, () => setNote('Location was not allowed. You can still open directions.'));
  };
  return (
    <Page id="branches" title="Branches and map" text="Move and zoom the map, or open directions to be guided there. This is a demo hospital: the maps show the real areas, but there is no real building.">
      <button onClick={locate} className={line}><Navigation className="w-5 h-5" />Show my distance</button>{note && <span role="status" className="ml-4">{note}</span>}
      <div className="mt-6 grid xl:grid-cols-2 gap-6">{branches.map((b, i) => (
        <article key={b.name} className={`${card} overflow-hidden`}>
          <iframe title={`Map of ${b.name}`} src={b.embed} loading="lazy" className="w-full h-80 border-0 bg-teal-100" />
          <div className="p-6"><h2 className="text-2xl font-bold text-slate-900">{b.name}</h2>
            <p className="mt-3 flex gap-3"><MapPin className="w-5 h-5 mt-0.5 shrink-0 text-teal-600" />{b.address}</p><p className="mt-2 flex gap-3"><Clock className="w-5 h-5 mt-0.5 text-teal-600" />{b.hours}</p><p className="mt-2 flex gap-3"><Phone className="w-5 h-5 mt-0.5 text-teal-600" />{b.phone} (demo number)</p>
            {km[i] !== undefined && <p className="mt-2 font-bold text-teal-700">{km[i].toFixed(1)} km from you in a straight line</p>}
            <p className="mt-3">Doctors: {doctors.filter((d) => d.branch === b.name).map((d) => d.name).join(', ')}</p>
            <a href={b.map} target="_blank" rel="noreferrer" className={`${main} mt-5`}><Navigation className="w-5 h-5" />Get directions</a></div>
        </article>))}</div>
    </Page>
  );
}

export const ReviewCard = ({ r }: { r: Review }) => <li className={`${card} p-5 flex flex-col`}><p className="flex justify-between gap-3"><Stars n={r.rating} />{r.sample && <span className="text-sm px-2.5 rounded-full bg-slate-100">Sample</span>}</p><p className="mt-3 text-slate-800">{r.text}</p><p className="mt-auto pt-4 text-sm"><b className="text-slate-900">{r.name}</b><br />{r.doctor}, {new Date(r.createdAt).toLocaleDateString('en-GB')}</p></li>;
export function Reviews({ user }: { user: User }) {
  const all = useList<Review>('reviews').sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const [who, setWho] = useState('');
  const [form, setForm] = useState({ name: user?.displayName || '', doctor: doctors[0].name, rating: 0, text: '' });
  const [note, setNote] = useState('');
  const shown = all.filter((r) => !who || r.doctor === who);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.rating) return setNote('Please choose the stars.');
    await addDoc(collection(db, 'reviews'), { ...form, createdAt: new Date().toISOString() });
    setForm({ ...form, rating: 0, text: '' });
    setNote('Thank you. Your review is added.');
  };
  return (
    <Page id="reviews" title="Reviews" text="Reviews marked Sample are examples for this demo. Add your own below.">
      <div className="grid lg:grid-cols-[1.7fr_1fr] gap-6 items-start">
        <div><div className={`${card} p-5 flex flex-wrap items-center justify-between gap-4`}><p className="flex items-center gap-3"><b className="text-4xl text-slate-900">{average(shown).toFixed(1)}</b><span><Stars n={average(shown)} /><br />{shown.length} reviews</span></p><select aria-label="Doctor" value={who} onChange={(e) => setWho(e.target.value)} className={`${field} mt-0 w-auto`}><option value="">All doctors</option>{doctors.map((d) => <option key={d.name}>{d.name}</option>)}</select></div>
          <ul className="mt-4 grid sm:grid-cols-2 gap-4">{shown.map((r) => <ReviewCard key={r.id} r={r} />)}</ul></div>
        <form onSubmit={submit} className={`${card} p-6 grid gap-4`}><h2 className="text-xl font-bold text-slate-900">Write a review</h2>
          <div className="flex" role="group" aria-label="Stars">{[1, 2, 3, 4, 5].map((i) => <button type="button" key={i} aria-label={`${i} stars`} aria-pressed={form.rating === i} onClick={() => setForm({ ...form, rating: i })} className="p-1"><Star className={`w-8 h-8 ${i <= form.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'}`} /></button>)}</div>
          <label className={label}>Name<input id="rev-name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={field} /></label><label className={label}>Doctor<select value={form.doctor} onChange={(e) => setForm({ ...form, doctor: e.target.value })} className={field}>{doctors.map((d) => <option key={d.name}>{d.name}</option>)}</select></label><label className={label}>Review<textarea id="rev-text" required rows={3} value={form.text} onChange={(e) => setForm({ ...form, text: e.target.value })} className={`${field} h-auto py-3`} /></label>
          <button className={main}>Add review</button>{note && <p role="status">{note}</p>}</form>
      </div>
    </Page>
  );
}

const films: [string, string, string, ActiveTab, string][] = [
  ['paracetamol', 'Paracetamol', 'For pain and fever. Follow the pack, and do not take two medicines that both contain it.', 'pharmacy', 'Order'],
  ['tablets', 'Taking tablets safely', 'Take tablets with water and at the same time each day. Keep them away from children.', 'pharmacy', 'Pharmacy'],
  ['pressure', 'Blood pressure check', 'Sit quietly for 5 minutes first, keep your feet flat and your arm at heart level.', 'book', 'Book a checkup'],
  ['doctor', 'Heart and lung check', 'The doctor listens for the heartbeat and breathing sounds. It is quick and painless.', 'doctors', 'Find a doctor'],
  ['scan', 'Reading an X-ray', 'Tell the staff before an X-ray if you may be pregnant.', 'lab', 'Lab tests'],
  ['lab', 'Blood under the microscope', 'A blood count looks at red cells, white cells and platelets.', 'lab', 'Lab tests'],
  ['care', 'Visiting a patient', 'Wash your hands before and after, and keep the visit short.', 'branches', 'Branches'],
  ['consult', 'Talking to a doctor online', 'Write down your symptoms, medicines and questions before you start.', 'chat', 'Ask Aurora'],
  ['pharmacist', 'At the pharmacy', 'Show your prescription, and ask how and when to take each medicine.', 'pharmacy', 'Pharmacy'],
];
export const Videos = () => (
  <Page id="videos" title="Health videos" text="Short silent clips that play here. General information only, not advice for your own case.">
    <ul className="grid sm:grid-cols-2 xl:grid-cols-3 gap-5">{films.map(([name, title, text, to, action]) => <li key={name} className={`${card} overflow-hidden flex flex-col`}><Clip name={name} label={title} controls className="aspect-[4/3] bg-pine" /><div className="p-5 grow flex flex-col"><h2 className="font-display text-2xl text-slate-900">{title}</h2><p className="mt-2 mb-3">{text}</p><a href={'#' + to} className="mt-auto font-semibold text-teal-700 underline">{action}</a></div></li>)}</ul>
  </Page>
);

export const Plans = ({ user }: { user: User }) => (
  <Page id="pricing" title="Plans" text="Demo pricing. No payment is taken.">
    <div className="grid md:grid-cols-3 gap-5">{([['Free', 0, ['Chat with Aurora', 'Book visits and lab tests', 'Order from the pharmacy'], 'chat'], ['Family', 1500, ['Everything in Free', 'Up to 5 family members', '10% off lab tests'], 'contact'], ['Professional', 3000, ['Everything in Family', 'Web search in AI answers', 'Priority support'], 'profile']] as [string, number, string[], ActiveTab][]).map(([n, p, x, tab], i) => <div key={n} className={`rounded-3xl p-7 flex flex-col ${i === 1 ? 'bg-teal-900 text-teal-50' : 'bg-white border border-slate-200'}`}><h2 className={`text-xl font-bold ${i === 1 ? 'text-white' : 'text-slate-900'}`}>{n}</h2><p className="mt-2"><b className={`text-4xl ${i === 1 ? 'text-white' : 'text-slate-900'}`}>{rs(p)}</b> per month</p><ul className="mt-5 mb-7 grid gap-2">{x.map((t) => <li key={t} className="flex gap-3"><Check className="w-5 h-5 mt-0.5 shrink-0 text-teal-500" />{t}</li>)}</ul><a href={'#' + tab} className={`mt-auto ${i === 1 ? `${btn} bg-lime-300 text-teal-950` : main}`}>{i === 0 ? 'Start for free' : i === 1 ? 'Ask about it' : user?.isPremium ? 'Already active' : 'Try it'}</a></div>)}</div>
  </Page>
);

const faqs = [
  ['Does this replace a doctor?', 'No. It gives general information only. In an emergency call 1122 or go to the nearest hospital.'],
  ['How do I book?', 'Open Book a Visit, choose a doctor, a day and a free time. You can also type "book" in the chat.'],
  ['Will I get an email?', 'Yes, when the hospital has set up its Gmail. Until then use Open in Gmail or Add to Google Calendar after booking.'],
  ['How do I cancel?', 'Open My Appointments and press Cancel. The time becomes free for others.'],
  ['Where is my data saved?', 'In your own browser, so it does not show on other devices. If you connect Gemini AI, chat messages go to Google. Please do not enter private medical records.'],
  ['Is this a real hospital?', 'No. Doctors, prices, records and sample reviews are made up for this demo. The photos show models from Unsplash, not these doctors. Medicine pictures are 3D drawings, and the videos are from Pexels.'],
];
export const Faq = () => <Page id="faq" title="Common questions"><div className={`${card} px-6 divide-y divide-slate-200`}>{faqs.map(([q, a], i) => <details key={q} open={i === 0} className="group py-5"><summary className="cursor-pointer list-none flex justify-between gap-4 text-lg font-semibold text-slate-900">{q}<ArrowRight className="w-5 h-5 mt-1 shrink-0 text-teal-600 transition-transform group-open:rotate-90" /></summary><p className="mt-3 max-w-2xl">{a}</p></details>)}</div></Page>;

export function Contact({ user }: { user: User }) {
  const [email, setEmail] = useState(user?.email || '');
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState('');
  useEffect(() => { if (user?.email) setEmail(user.email); }, [user]);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    await addDoc(collection(db, 'tickets'), { userId: user?.uid || 'anonymous', email, subject: 'Website message', message, status: 'open', createdAt: new Date().toISOString() });
    setMessage('');
    setSent('Saved. The admin can read it in Management, Messages.');
  };
  return (
    <Page id="contact" title="Contact us">
      <div className="grid lg:grid-cols-2 gap-6 items-start">
        <form onSubmit={submit} className={`${card} p-6 sm:p-8 grid gap-4`}><label className={label}>Email<input id="contact-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className={field} /></label><label className={label}>Message<textarea id="contact-message" required rows={4} value={message} onChange={(e) => setMessage(e.target.value)} className={`${field} h-auto py-3`} /></label><button className={main}>Send message</button>{sent && <p role="status" className="text-teal-800">{sent}</p>}</form>
        <div className="grid gap-4">{branches.map((b) => <a key={b.name} href="#branches" className={`${card} p-6 hover:border-teal-500`}><b className="text-xl text-slate-900">{b.name}</b><br />{b.address}<br />{b.phone} (demo number)<br /><span className="font-semibold text-teal-700 underline">See map</span></a>)}<img src={photos.consult(900, 420)} alt="Doctor talking with a mother and child" loading="lazy" className="w-full h-56 object-cover rounded-2xl bg-teal-200" /></div>
      </div>
    </Page>
  );
}
