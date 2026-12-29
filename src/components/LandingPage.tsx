import React, { useState } from 'react';
import { ArrowRight, Brain, Building2, CalendarCheck, Check, Clock, HeartPulse, MapPin, MessageCircle, Baby, Pill, Search, Stethoscope } from 'lucide-react';
import { ActiveTab, UserProfile } from '../types';
import { collection, addDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { branches, doctors, isoDay, newBooking, photos, showDay, worksOn } from '../lib/hospital';

const services = [
  { icon: MessageCircle, title: 'Ask Aurora', text: 'Chat about symptoms, medicines and timings in English or Roman Urdu.' },
  { icon: Stethoscope, title: 'Doctor specialists', text: 'Heart, child, brain and general care, with clear fees.' },
  { icon: Building2, title: 'Two branches', text: 'Downtown is open day and night. Westside is open 8 AM to 10 PM.' },
  { icon: Pill, title: 'Pharmacy', text: 'See which medicines we keep and which need a prescription.' },
];
const steps = [
  ['Choose a doctor', 'Search by specialty or branch and compare fees.'],
  ['Pick a day', 'The form only accepts days when your doctor works.'],
  ['Get your token', 'Your queue number appears straight away.'],
  ['Track the visit', 'See or cancel it any time in My Appointments.'],
];
const plans = [
  { name: 'Free', price: '$0', points: ['Chat with Aurora', 'Doctor and medicine search', 'Booking tokens', 'Export chats as PDF'] },
  { name: 'Professional', price: '$19', points: ['Everything in Free', 'Web search in AI answers', 'Image tools in the server version'] },
];
const faqs = [
  ['Does this replace a doctor?', 'No. It gives general information only. Always speak to a doctor about your own health, and call your local emergency number in an emergency.'],
  ['Where is my data saved?', 'On this website your account, bookings and chats stay in your own browser. If you connect Gemini AI, your messages are sent to Google to get answers. Please do not enter private medical records.'],
  ['Do I need a Gemini key?', 'No. Aurora answers hospital questions and common symptoms without one. A key is only needed for open questions and for reading files or images.'],
  ['Are the doctors and tokens real?', 'No. This is a demo hospital. The photos show models from Unsplash, not real staff.'],
];
const careIcons = [HeartPulse, Baby, Brain, Stethoscope];

const Ring = ({ c }: { c: string }) => <span aria-hidden className={`absolute w-6 h-6 rounded-full border-4 border-teal-500 ${c}`} />;
const Cross = ({ c }: { c: string }) => <span aria-hidden className={`absolute text-3xl leading-none font-light text-teal-600 ${c}`}>×</span>;

interface Props { onNavigate: (tab: ActiveTab) => void; currentUser: UserProfile | null }

export default function LandingPage({ onNavigate, currentUser }: Props) {
  const [role, setRole] = useState('');
  const [branch, setBranch] = useState('');
  const [form, setForm] = useState({ name: currentUser?.displayName || '', doctor: doctors[0].name, date: '' });
  const [token, setToken] = useState('');
  const [bookError, setBookError] = useState('');
  const [email, setEmail] = useState(currentUser?.email || '');
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState('');

  const go = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  const shown = doctors.filter((d) => (!role || d.role === role) && (!branch || d.branch === branch));
  const chosen = doctors.find((d) => d.name === form.doctor)!;
  const choose = (name: string) => { setForm({ ...form, doctor: name }); setToken(''); setBookError(''); go('book'); };

  const book = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!worksOn(chosen, form.date)) return setBookError(`${chosen.name} works ${chosen.when}. Please choose one of those days.`);
    try {
      const b = newBooking(chosen, form.name, form.date, currentUser?.uid || 'anonymous');
      await addDoc(collection(db, 'bookings'), b);
      setBookError('');
      setToken(b.tokenNumber);
    } catch { setBookError('Your booking could not be saved. Please try again.'); }
  };
  const contact = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await addDoc(collection(db, 'tickets'), { userId: currentUser?.uid || 'anonymous', email, subject: 'Website message', message, status: 'open', createdAt: new Date().toISOString() });
      setMessage('');
      setSent('Saved. This demo keeps messages in your browser and does not email anyone.');
    } catch { setSent('Your message could not be saved. Please try again.'); }
  };

  const field = 'mt-1.5 w-full h-12 px-4 rounded-xl border border-slate-300 bg-white text-slate-900 text-base';
  const label = 'text-sm font-semibold text-slate-700';
  const h2 = 'text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 text-balance';
  const wrap = 'max-w-6xl mx-auto px-4 sm:px-6';
  const main = 'rounded-lg bg-teal-600 hover:bg-teal-700 text-white font-semibold';

  return (
    <div id="landing-page" className="bg-white text-slate-600 text-base">
      <section className="bg-linear-120 from-teal-100 via-white to-lime-100 overflow-hidden">
        <div className={`${wrap} py-12 lg:py-16 grid lg:grid-cols-2 gap-12 items-center`}>
          <div>
            <h1 className="text-[2.7rem] sm:text-6xl font-bold tracking-tight leading-[1.08] text-slate-900">Easily find<br />your <span className="text-teal-600">right doctor</span></h1>
            <p className="mt-5 text-lg max-w-md">Check timings and fees, book a visit, or ask Aurora, our AI assistant, about your symptoms.</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <button onClick={() => go('book')} className={`${main} h-13 px-7`}>Book a visit</button>
              <button id="try-ai-btn" onClick={() => onNavigate('chat')} className="h-13 px-7 rounded-lg border-2 border-teal-600 text-teal-800 hover:bg-teal-50 font-semibold">Chat with Aurora</button>
            </div>
            <div className="mt-8 flex items-center gap-4">
              <div className="flex -space-x-3">{doctors.map((d) => <img key={d.name} src={d.photo(96, 96)} alt="" className="w-12 h-12 rounded-full border-3 border-white object-cover bg-teal-200" />)}</div>
              <p><b className="text-slate-900">4 specialists</b><br />at 2 branches</p>
            </div>
          </div>
          <div className="relative mx-auto w-full max-w-md aspect-square">
            <div className="absolute inset-3 translate-x-4 translate-y-4 border-2 border-dashed border-teal-500 rounded-[58%_42%_38%_62%/48%_56%_44%_52%]" />
            <div className="absolute inset-3 bg-teal-500 rounded-[58%_42%_38%_62%/48%_56%_44%_52%] overflow-hidden"><img src={photos.doctor(900, 900)} alt="Smiling doctor in a white coat" className="w-full h-full object-cover" /></div>
            <img src={doctors[2].photo(360, 360)} alt="Doctor at her desk" className="absolute -left-2 bottom-0 w-36 h-36 sm:w-44 sm:h-44 rounded-full border-8 border-white object-cover bg-teal-200" />
            <Ring c="top-6 left-2" /><Ring c="bottom-2 right-10" /><Cross c="top-0 right-6" /><Cross c="bottom-24 -right-1" />
          </div>
        </div>
      </section>

      <div className="bg-teal-500 text-white">
        <dl className={`${wrap} py-6 grid grid-cols-2 lg:grid-cols-4 gap-6 text-center`}>
          {[['4', 'Specialist doctors'], ['2', 'Hospital branches'], ['24/7', 'Downtown branch'], ['11', 'Medicines listed']].map(([n, t]) => <div key={t} className="flex flex-col-reverse"><dt className="font-semibold">{t}</dt><dd className="text-4xl font-bold">{n}</dd></div>)}
        </dl>
      </div>

      <section className={`${wrap} pt-16`}>
        <h2 className={`${h2} text-center`}>Find your <span className="text-teal-600">perfect doctor</span></h2>
        <form onSubmit={(e) => { e.preventDefault(); go('doctors'); }} className="mt-8 bg-white rounded-2xl shadow-xl shadow-teal-900/10 border border-teal-100 p-5 grid sm:grid-cols-[1fr_1fr_auto] gap-4 items-end">
          <label className={label}>Specialty<select id="find-role" value={role} onChange={(e) => setRole(e.target.value)} className={field}><option value="">Any specialty</option>{doctors.map((d) => <option key={d.role}>{d.role}</option>)}</select></label>
          <label className={label}>Hospital<select id="find-branch" value={branch} onChange={(e) => setBranch(e.target.value)} className={field}><option value="">Any branch</option>{branches.map((b) => <option key={b.name}>{b.name}</option>)}</select></label>
          <button className={`${main} h-12 px-7 flex items-center justify-center gap-2`}><Search className="w-5 h-5" />Find a doctor</button>
        </form>
      </section>

      <section id="services" className={`${wrap} py-20 scroll-mt-16 grid lg:grid-cols-2 gap-12 items-center`}>
        <div className="relative mr-4 mb-4"><div className="absolute inset-0 translate-x-4 translate-y-4 rounded-3xl rounded-br-[6rem] bg-teal-500" /><img src={photos.surgery(900, 1000)} alt="Surgeons at work in an operating room" loading="lazy" className="relative w-full aspect-[9/10] object-cover rounded-3xl rounded-br-[6rem] bg-teal-200" /></div>
        <div>
          <h2 className={h2}>Comprehensive <span className="text-teal-600">healthcare</span> services</h2>
          <ul className="mt-8 grid gap-4">
            {services.map(({ icon: Icon, title, text }, i) => (
              <li key={title} className={`flex gap-4 p-4 rounded-2xl ${i === 0 ? 'border-2 border-teal-500 shadow-lg shadow-teal-900/10' : ''}`}>
                <span className="w-14 h-14 shrink-0 rounded-full bg-teal-100 text-teal-700 grid place-items-center"><Icon className="w-7 h-7" /></span>
                <div><h3 className="text-lg font-bold text-slate-900">{title}</h3><p>{text}</p></div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className={wrap}>
        <div className="relative overflow-hidden rounded-3xl bg-teal-500 text-white grid md:grid-cols-2">
          <div className="p-8 sm:p-12"><h2 className="text-3xl sm:text-4xl font-bold leading-tight">Easy online appointment booking</h2><p className="mt-3 text-lg font-medium">No login needed. It takes less than a minute.</p><button onClick={() => go('book')} className="mt-6 h-12 px-6 rounded-lg bg-white text-teal-800 hover:bg-teal-50 font-semibold">Book now</button></div>
          <div className="relative h-72 md:h-auto"><div className="absolute -left-10 -top-10 w-[130%] aspect-square rounded-full bg-teal-700" /><img src={photos.booking(900, 700)} alt="Doctor waiting at his desk" loading="lazy" className="absolute inset-0 w-full h-full object-cover md:rounded-l-[10rem]" />
            <button onClick={() => onNavigate('chat')} className="absolute right-4 bottom-4 bg-white text-slate-900 rounded-2xl px-4 py-3 flex items-center gap-3 font-semibold shadow-lg"><MessageCircle className="w-6 h-6 text-teal-600" />Ask Aurora first</button></div>
        </div>
      </section>

      <section id="doctors" className={`${wrap} py-20 scroll-mt-16`}>
        <div className="flex flex-wrap items-end justify-between gap-4"><h2 className={h2}>Experts for <span className="text-teal-600">your health</span></h2>{(role || branch) && <button onClick={() => { setRole(''); setBranch(''); }} className="font-semibold text-teal-700 underline">Show all doctors</button>}</div>
        {shown.length === 0 && <p className="mt-8 bg-teal-50 rounded-2xl p-6">No doctor matches both choices. Try another branch or specialty.</p>}
        <div className="mt-10 grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {shown.map((d) => {
            const i = doctors.indexOf(d);
            const Icon = careIcons[i];
            return (
              <article key={d.name} className={`relative overflow-hidden rounded-2xl border-2 bg-white flex flex-col ${i % 2 ? 'border-amber-400' : 'border-teal-500'}`}>
                <img src={d.photo(500, 520)} alt={`${d.name}, ${d.role}`} loading="lazy" className="w-full aspect-[1/1.04] object-cover bg-teal-100" />
                <span className={`absolute left-0 top-0 w-24 h-24 [clip-path:polygon(0_0,100%_0,0_100%)] ${i % 2 ? 'bg-amber-400 text-teal-950' : 'bg-teal-500 text-white'}`}><Icon className="m-3 w-8 h-8" /></span>
                <div className="p-5 flex flex-col grow">
                  <h3 className="text-lg font-bold text-slate-900">{d.name}</h3><p className="text-teal-700 font-semibold">{d.role}</p>
                  <p className="mt-2 text-[15px]">{d.when}, {d.hours}<br />{d.branch}</p>
                  <div className="mt-auto pt-4 flex items-center justify-between"><b className="text-xl text-slate-900">{d.fee}</b><button onClick={() => choose(d.name)} className={`${main} h-11 px-5`}>Book</button></div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <section className="bg-lime-50 py-20">
        <div className={wrap}>
          <h2 className={`${h2} text-center`}>Simple, clear and patient focused</h2>
          <img src={photos.checkup(1400, 620)} alt="Doctor checking a patient's blood pressure" loading="lazy" className="mt-10 w-full h-72 sm:h-[26rem] object-cover rounded-3xl bg-teal-200" />
          <ol className="-mt-16 relative px-3 sm:px-8 grid sm:grid-cols-2 lg:grid-cols-4 gap-4">{steps.map(([t, x], i) => <li key={t} className="bg-white rounded-2xl p-5 shadow-lg shadow-teal-900/10"><span className="text-teal-600 font-bold">{i + 1}</span><h3 className="mt-2 font-bold text-slate-900">{t}</h3><p className="mt-1 text-[15px]">{x}</p></li>)}</ol>
          <div className="mt-14 grid md:grid-cols-3 gap-5">
            <div className="rounded-3xl bg-lime-300 text-teal-950 p-7"><p className="flex items-center gap-3 text-xl font-bold"><Clock className="w-7 h-7" />Opening hours</p>{branches.map((b) => <p key={b.name} className="mt-5"><b>{b.name}</b><br />{b.hours}</p>)}</div>
            <div className="rounded-3xl bg-teal-500 text-white p-7"><p className="flex items-center gap-3 text-xl font-bold"><MapPin className="w-7 h-7" />Our locations</p>{branches.map((b) => <p key={b.name} className="mt-5 font-medium">{b.address}<br /><a href={b.map} target="_blank" rel="noreferrer" className="underline font-bold">Open map</a></p>)}</div>
            <div className="rounded-3xl bg-teal-900 text-white p-7 flex flex-col"><p className="flex items-center gap-3 text-xl font-bold"><CalendarCheck className="w-7 h-7" />Appointments</p><p className="mt-5">Book online, or call the front desk at {branches[0].phone}.</p><button onClick={() => go('book')} className="mt-auto self-start h-11 px-5 rounded-full bg-white text-teal-900 font-semibold">Request a visit</button></div>
          </div>
        </div>
      </section>

      <section id="book" className={`${wrap} py-20 scroll-mt-16 grid lg:grid-cols-2 gap-10 items-stretch`}>
        <div className="relative min-h-80 rounded-3xl overflow-hidden bg-teal-800"><img src={photos.consult(900, 1000)} alt="Doctor talking with a mother and child" loading="lazy" className="absolute inset-0 w-full h-full object-cover" /><div className="absolute inset-x-0 bottom-0 bg-linear-to-t from-teal-950 to-transparent p-7 pt-28 text-white"><h2 className="text-3xl font-bold">Book your visit today</h2><p className="mt-2">{chosen.name} sees patients {chosen.when}, {chosen.hours}. Fee {chosen.fee}.</p></div></div>
        {token ? (
          <div role="status" className="self-center text-center py-10"><p className="font-semibold">Your token</p><p id="token" className="mt-2 text-5xl font-bold text-teal-600">{token}</p><p className="mt-4 text-lg">{form.name} with {chosen.name}<br />{showDay(form.date)}, {chosen.hours}</p><p className="mt-3 text-sm">Demo token. It is not sent to a real hospital.</p>
            <div className="mt-6 flex flex-wrap justify-center gap-3"><button onClick={() => onNavigate('appointments')} className={`${main} h-12 px-6`}>My appointments</button><button onClick={() => { setToken(''); setForm({ ...form, date: '' }); }} className="h-12 px-6 font-semibold text-teal-700 underline">Book another</button></div></div>
        ) : (
          <form onSubmit={book} className="self-center grid gap-5">
            <label className={label}>Patient name<input id="book-name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Enter full name" className={field} /></label>
            <label className={label}>Doctor<select id="book-doctor" value={form.doctor} onChange={(e) => setForm({ ...form, doctor: e.target.value })} className={field}>{doctors.map((d) => <option key={d.name} value={d.name}>{d.name}, {d.role}</option>)}</select></label>
            <label className={label}>Date<input id="book-date" type="date" required min={isoDay()} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className={field} /></label>
            {bookError && <p role="alert" className="text-red-700">{bookError}</p>}
            <button className={`${main} h-13`}>Send appointment</button>
          </form>
        )}
      </section>

      <section id="pricing-section" className={`${wrap} pb-20 scroll-mt-20`}>
        <h2 className={h2}>Plans</h2><p className="mt-2">Demo pricing. No payment is taken.</p>
        <div className="mt-8 grid md:grid-cols-2 gap-5">{plans.map((p, i) => (
          <div key={p.name} className={`rounded-3xl p-7 flex flex-col ${i ? 'bg-teal-100' : 'border-2 border-teal-100'}`}><h3 className="text-xl font-bold text-slate-900">{p.name}</h3><p className="mt-2 text-slate-900"><b className="text-5xl">{p.price}</b> per month</p><ul className="mt-5 mb-7 grid gap-2">{p.points.map((x) => <li key={x} className="flex gap-3"><Check className="w-5 h-5 mt-0.5 shrink-0 text-teal-600" />{x}</li>)}</ul><button onClick={() => onNavigate(i ? 'profile' : 'chat')} className={`mt-auto h-12 ${i ? main : 'rounded-lg border-2 border-teal-600 text-teal-800 hover:bg-teal-50 font-semibold'}`}>{i ? (currentUser?.isPremium ? 'Already active' : 'Try Professional') : 'Start for free'}</button></div>))}</div>
      </section>

      <section id="faq-section" className={`${wrap} pb-20 scroll-mt-20 grid lg:grid-cols-[1fr_2fr] gap-8`}>
        <h2 className={h2}>Common questions</h2>
        <div className="divide-y divide-slate-200 border-y border-slate-200">{faqs.map(([q, a], i) => <details key={q} open={i === 0} className="group py-5"><summary className="cursor-pointer list-none flex justify-between gap-4 text-lg font-semibold text-slate-900">{q}<ArrowRight className="w-5 h-5 mt-1 shrink-0 text-teal-600 transition-transform group-open:rotate-90" /></summary><p className="mt-3 max-w-2xl">{a}</p></details>)}</div>
      </section>

      <section id="contact-section" className="bg-linear-120 from-teal-100 via-white to-lime-100 py-16 scroll-mt-16">
        <div className={`${wrap} grid lg:grid-cols-[1fr_1.4fr] gap-10 items-center`}>
          <div><h2 className={h2}>Contact us</h2>{branches.map((b) => <p key={b.name} className="mt-5"><b className="text-slate-900">{b.name}</b><br />{b.address}<br />{b.phone}</p>)}</div>
          <form onSubmit={contact} className="bg-white rounded-3xl p-6 sm:p-8 grid gap-4 shadow-lg shadow-teal-900/10">
            <label className={label}>Email<input id="contact-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className={field} /></label>
            <label className={label}>Message<textarea id="contact-message" required rows={3} value={message} onChange={(e) => setMessage(e.target.value)} className={`${field} h-auto py-3`} /></label>
            <button className={`${main} h-12`}>Send message</button>{sent && <p role="status" className="text-teal-800">{sent}</p>}
          </form>
        </div>
      </section>
    </div>
  );
}
