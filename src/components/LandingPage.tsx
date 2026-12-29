import React, { useState } from 'react';
import { ArrowRight, CalendarCheck, Check, Clock, HeartPulse, MapPin, MessageCircle, Pill, Search, Sparkles, Stethoscope } from 'lucide-react';
import { ActiveTab, UserProfile } from '../types';
import { collection, addDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import robotImage from '../assets/images/friendly_healthcare_robot_1783486438296.jpg';

const doctors = [
  { name: 'Dr. Sarah Jenkins', role: 'Cardiologist', branch: 'Downtown General', days: [1, 2, 3, 4], when: 'Mon to Thu', hours: '9 AM - 3 PM', fee: '$150', skin: '#f2c9a5', hair: '#6b3f24', long: true, bg: '#d5f5e6' },
  { name: 'Dr. Michael Chen', role: 'Pediatrician', branch: 'Downtown General', days: [1, 3, 5], when: 'Mon, Wed, Fri', hours: '10 AM - 5 PM', fee: '$100', skin: '#f0c8a0', hair: '#1d1b22', long: false, bg: '#fde9c0' },
  { name: 'Dr. Elena Rostova', role: 'Neurologist', branch: 'Westside Wellness', days: [1, 2, 4], when: 'Mon, Tue, Thu', hours: '11 AM - 4 PM', fee: '$200', skin: '#f7d7bd', hair: '#c98a3c', long: true, bg: '#d3ecf5' },
  { name: 'Dr. James Wilson', role: 'General Physician', branch: 'Westside Wellness', days: [1, 2, 3, 4, 5], when: 'Mon to Fri', hours: '8 AM - 12 PM', fee: '$80', skin: '#8d5a3b', hair: '#191414', long: false, bg: '#e2f3c9' },
];

const services = [
  { icon: Stethoscope, title: 'Doctor timings and fees', text: 'Working days, hours, off days and consultation fee for every doctor.' },
  { icon: CalendarCheck, title: 'Booking tokens', text: 'Pick a doctor and a date, and get your queue number straight away.' },
  { icon: MapPin, title: 'Branches and maps', text: 'Addresses, opening hours and directions for both branches.' },
  { icon: Pill, title: 'Medicine list', text: 'See what the pharmacy keeps and which medicines need a prescription.' },
  { icon: HeartPulse, title: 'Health basics', text: 'Plain answers on fever, headache, cold, blood pressure and diabetes.' },
  { icon: Sparkles, title: 'AI answers', text: 'Connect a Gemini key to ask any health question or have a report explained.' },
];

const plans = [
  { name: 'Free', price: '$0', points: ['Chat with the assistant', 'Doctor, branch and medicine search', 'Booking tokens', 'Export chats as PDF'] },
  { name: 'Professional', price: '$19', points: ['Everything in Free', 'Web search in AI answers', 'Image tools in the server version'] },
];

const faqs = [
  ['Does this replace a doctor?', 'No. It gives general information only. Always speak to a doctor about your own health, and call your local emergency number in an emergency.'],
  ['Where is my data saved?', 'On this website your account and chats stay in your own browser. If you connect Gemini AI, your messages are sent to Google to get answers. Please do not enter private medical records.'],
  ['Do I need a Gemini key?', 'No. The assistant answers hospital questions without one. A key is only needed for open health questions and for reading files or images.'],
  ['Are the booking tokens real?', 'No. This is a demo hospital, so tokens are not sent to a real clinic.'],
];

function DoctorPicture({ d }: { d: (typeof doctors)[number] }) {
  return (
    <svg viewBox="0 0 200 170" className="w-full block" role="img" aria-label={`Illustration of ${d.name}`} style={{ background: d.bg }}>
      {d.long && <path d="M60 78c0-34 16-54 40-54s40 20 40 54c0 24 6 34 10 46H50c4-12 10-22 10-46z" fill={d.hair} />}
      <path d="M28 170c2-34 24-46 50-50h44c26 4 48 16 50 50z" fill="#fff" />
      <path d="M80 118h40l-20 40z" fill="#12a876" />
      <path d="M87 100h26v20c0 7-6 13-13 13s-13-6-13-13z" fill={d.skin} />
      <path d="M87 108c8 7 18 7 26 0v6c-8 6-18 6-26 0z" fill="#000" opacity=".12" />
      <ellipse cx="100" cy="78" rx="28" ry="33" fill={d.skin} />
      {d.long
        ? <path d="M70 80c0-32 12-48 32-48 18 0 29 14 29 46-8-6-14-16-17-26-8 14-26 20-44 28z" fill={d.hair} />
        : <path d="M70 76c-4-28 8-46 31-46 22 0 33 17 29 46-3-5-4-11-5-17-12 2-32 1-46-5-3 6-6 14-9 22z" fill={d.hair} />}
      <g fill="#2a2320"><circle cx="89" cy="80" r="2.8" /><circle cx="111" cy="80" r="2.8" /></g>
      <path d="M91 94c5 6 13 6 18 0" fill="none" stroke="#2a2320" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M78 119 62 170M122 119l16 51" stroke="#d6dde3" strokeWidth="2" />
      <path d="M76 121c-4 20 0 32 12 34M124 121c5 16 4 24 0 30" fill="none" stroke="#0e4033" strokeWidth="4" strokeLinecap="round" />
      <circle cx="123" cy="155" r="6" fill="#f5a524" stroke="#0e4033" strokeWidth="3" />
    </svg>
  );
}

interface Props {
  onNavigate: (tab: ActiveTab) => void;
  currentUser: UserProfile | null;
}

export default function LandingPage({ onNavigate, currentUser }: Props) {
  const [role, setRole] = useState('');
  const [branch, setBranch] = useState('');
  const [name, setName] = useState(currentUser?.displayName || '');
  const [doctor, setDoctor] = useState(doctors[0].name);
  const [date, setDate] = useState('');
  const [token, setToken] = useState('');
  const [bookError, setBookError] = useState('');
  const [email, setEmail] = useState(currentUser?.email || '');
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState('');

  const go = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  const shown = doctors.filter((d) => (!role || d.role === role) && (!branch || d.branch === branch));
  const chosen = doctors.find((d) => d.name === doctor)!;
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

  const book = async (e: React.FormEvent) => {
    e.preventDefault();
    setBookError('');
    if (!chosen.days.includes(new Date(date + 'T12:00').getDay())) {
      setBookError(`${chosen.name} is available ${chosen.when}. Please choose one of those days.`);
      return;
    }
    const tokenNumber = `#HOSP-${1000 + Math.floor(Math.random() * 9000)}`;
    try {
      await addDoc(collection(db, 'bookings'), {
        patientName: name, doctorName: chosen.name, branchName: chosen.branch, appointmentDate: date, tokenNumber,
        userId: currentUser?.uid || 'anonymous', createdAt: new Date().toISOString(), status: 'pending',
      });
      setToken(tokenNumber);
    } catch {
      setBookError('Your token could not be saved. Please try again.');
    }
  };

  const contact = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await addDoc(collection(db, 'tickets'), {
        userId: currentUser?.uid || 'anonymous', email, subject: 'Website message', message, status: 'open', createdAt: new Date().toISOString(),
      });
      setMessage('');
      setSent('Saved. This demo keeps messages in your browser and does not email anyone.');
    } catch {
      setSent('Your message could not be saved. Please try again.');
    }
  };

  const field = 'mt-1.5 w-full h-12 px-4 rounded-xl border border-slate-300 bg-white text-slate-900 text-base';
  const h2 = 'text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 text-balance';
  const wrap = 'max-w-6xl mx-auto px-4 sm:px-6';

  return (
    <div id="landing-page" className="bg-white text-slate-600 text-base">
      <section className="bg-teal-50">
        <div className={`${wrap} pt-10 pb-24 lg:pt-16 lg:pb-28 grid lg:grid-cols-[1.05fr_1fr] gap-10 items-center`}>
          <div>
            <h1 className="text-[2.6rem] sm:text-6xl font-bold tracking-tight leading-[1.05] text-slate-900 text-balance">Find the right doctor, day or night</h1>
            <p className="mt-5 text-lg max-w-lg">Meet Aurora, your hospital assistant. Ask about timings, fees, branches and medicines, or get a booking token in under a minute.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <button id="try-ai-btn" onClick={() => onNavigate('chat')} className="px-6 h-13 rounded-full bg-teal-600 hover:bg-teal-700 text-white font-semibold flex items-center gap-2"><MessageCircle className="w-5 h-5" />Chat with Aurora</button>
              <button onClick={() => go('book')} className="px-6 h-13 rounded-full border-2 border-teal-600 text-teal-800 hover:bg-teal-100 font-semibold">Book a visit</button>
            </div>
          </div>
          <div className="relative">
            <div className="relative rounded-[2.5rem] rounded-tl-[8rem] bg-teal-900 overflow-hidden h-[23rem] sm:h-[29rem]">
              <div className="absolute w-[26rem] h-[26rem] rounded-full bg-teal-700 left-1/2 -translate-x-1/2 top-10" />
              <img src={robotImage} alt="Aurora, the hospital assistant robot, waving" className="absolute left-1/2 -translate-x-1/2 -top-4 w-[38rem] sm:w-[46rem] max-w-none mix-blend-screen" />
            </div>
            <div className="absolute left-3 lg:-left-6 bottom-20 bg-white rounded-2xl rounded-bl-sm shadow-lg px-4 py-3 text-sm text-slate-700">When is Dr. Chen in?</div>
            <div className="absolute right-3 bottom-5 bg-amber-300 rounded-2xl rounded-br-sm shadow-lg px-4 py-3 text-sm font-semibold text-teal-950">Mon, Wed and Fri, 10 to 5</div>
          </div>
        </div>
      </section>

      <div className={`${wrap} -mt-14 relative`}>
        <form onSubmit={(e) => { e.preventDefault(); go('doctors'); }} className="bg-white rounded-3xl shadow-xl border border-slate-100 p-5 sm:p-6 grid sm:grid-cols-[1fr_1fr_auto] gap-4 items-end">
          <label className="text-sm font-semibold text-slate-700">Specialty
            <select id="find-role" value={role} onChange={(e) => setRole(e.target.value)} className={field}><option value="">Any specialty</option>{doctors.map((d) => <option key={d.role}>{d.role}</option>)}</select>
          </label>
          <label className="text-sm font-semibold text-slate-700">Branch
            <select id="find-branch" value={branch} onChange={(e) => setBranch(e.target.value)} className={field}><option value="">Any branch</option><option>Downtown General</option><option>Westside Wellness</option></select>
          </label>
          <button className="h-12 px-7 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold flex items-center justify-center gap-2"><Search className="w-5 h-5" />Find a doctor</button>
        </form>
      </div>

      <section id="services" className={`${wrap} py-20 scroll-mt-16`}>
        <h2 className={h2}>Everything you ask at the front desk</h2>
        <div className="mt-10 grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {services.map(({ icon: Icon, title, text }, i) => (
            <div key={title} className="relative overflow-hidden rounded-3xl border border-slate-200 p-6 pt-24">
              <span className={`absolute left-0 top-0 w-20 h-20 rounded-br-[2.5rem] grid place-items-center ${i % 3 === 1 ? 'bg-amber-300 text-teal-950' : 'bg-teal-600 text-white'}`}><Icon className="w-8 h-8" /></span>
              <h3 className="text-xl font-bold text-slate-900">{title}</h3>
              <p className="mt-2">{text}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="doctors" className="bg-teal-50 py-20 scroll-mt-16">
        <div className={wrap}>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 className={h2}>Our doctors</h2>
            {(role || branch) && <button onClick={() => { setRole(''); setBranch(''); }} className="font-semibold text-teal-700 underline">Show all doctors</button>}
          </div>
          {shown.length === 0 && <p className="mt-8 bg-white rounded-2xl p-6">No doctor matches both choices. Try another branch or specialty.</p>}
          <div className="mt-10 grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {shown.map((d) => (
              <article key={d.name} className="bg-white rounded-3xl overflow-hidden flex flex-col">
                <DoctorPicture d={d} />
                <div className="p-5 flex flex-col grow">
                  <h3 className="text-lg font-bold text-slate-900">{d.name}</h3>
                  <p className="text-teal-700 font-semibold">{d.role}</p>
                  <p className="mt-3 text-[15px]">{d.when}<br />{d.hours}<br />{d.branch}</p>
                  <div className="mt-auto pt-5 flex items-center justify-between">
                    <span className="text-xl font-bold text-slate-900">{d.fee}</span>
                    <button onClick={() => { setDoctor(d.name); setToken(''); setBookError(''); go('book'); }} className="px-4 h-11 rounded-full bg-teal-100 hover:bg-teal-200 text-teal-800 font-semibold">Book</button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="book" className="bg-teal-900 text-teal-100 scroll-mt-16">
        <div className={`${wrap} py-20 grid lg:grid-cols-2 gap-12 items-center`}>
          <div>
            <h2 className="text-3xl sm:text-5xl font-bold tracking-tight text-white text-balance">Get your booking token now</h2>
            <p className="mt-4 text-lg max-w-md">Choose a doctor and a day they work. You will see your queue number on this page.</p>
            <p className="mt-6 flex items-start gap-3 max-w-md"><Clock className="w-5 h-5 mt-0.5 shrink-0 text-amber-300" />{chosen.name} sees patients {chosen.when}, {chosen.hours}, at {chosen.branch}. The fee is {chosen.fee}.</p>
          </div>
          <div className="bg-white text-slate-600 rounded-3xl p-6 sm:p-8">
            {token ? (
              <div className="text-center py-6" role="status">
                <p className="font-semibold">Your token</p>
                <p id="token" className="mt-2 text-5xl font-bold text-teal-700">{token}</p>
                <p className="mt-4">{name}, {chosen.name}<br />{new Date(date + 'T12:00').toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}</p>
                <p className="mt-4 text-sm">Demo token. It is not sent to a real hospital.</p>
                <button onClick={() => setToken('')} className="mt-6 font-semibold text-teal-700 underline">Book another visit</button>
              </div>
            ) : (
              <form onSubmit={book} className="grid gap-4">
                <label className="text-sm font-semibold text-slate-700">Patient name<input id="book-name" required value={name} onChange={(e) => setName(e.target.value)} className={field} /></label>
                <label className="text-sm font-semibold text-slate-700">Doctor<select id="book-doctor" value={doctor} onChange={(e) => setDoctor(e.target.value)} className={field}>{doctors.map((d) => <option key={d.name} value={d.name}>{d.name}, {d.role}</option>)}</select></label>
                <label className="text-sm font-semibold text-slate-700">Date<input id="book-date" type="date" required min={today} value={date} onChange={(e) => setDate(e.target.value)} className={field} /></label>
                {bookError && <p role="alert" className="text-red-700 text-[15px]">{bookError}</p>}
                <button className="h-13 rounded-full bg-teal-600 hover:bg-teal-700 text-white font-semibold">Get my token</button>
              </form>
            )}
          </div>
        </div>
      </section>

      <section id="pricing-section" className={`${wrap} py-20 scroll-mt-16`}>
        <h2 className={h2}>Plans</h2>
        <p className="mt-3">Demo pricing. No payment is taken.</p>
        <div className="mt-8 grid md:grid-cols-2 gap-5">
          {plans.map((p, i) => (
            <div key={p.name} className={`rounded-3xl p-7 flex flex-col ${i ? 'bg-teal-100' : 'border border-slate-200'}`}>
              <h3 className="text-xl font-bold text-slate-900">{p.name}</h3>
              <p className="mt-2 text-slate-900"><span className="text-5xl font-bold">{p.price}</span> per month</p>
              <ul className="mt-6 mb-7 grid gap-2.5">{p.points.map((x) => <li key={x} className="flex gap-3"><Check className="w-5 h-5 mt-0.5 shrink-0 text-teal-600" />{x}</li>)}</ul>
              <button onClick={() => onNavigate(i ? 'profile' : 'chat')} className={`mt-auto h-12 rounded-full font-semibold ${i ? 'bg-teal-600 hover:bg-teal-700 text-white' : 'border-2 border-teal-600 text-teal-800 hover:bg-teal-50'}`}>{i ? (currentUser?.isPremium ? 'Already active' : 'Try Professional') : 'Start for free'}</button>
            </div>
          ))}
        </div>
      </section>

      <section id="faq-section" className={`${wrap} pb-20 scroll-mt-16 grid lg:grid-cols-[1fr_2fr] gap-8`}>
        <h2 className={h2}>Common questions</h2>
        <div className="divide-y divide-slate-200 border-y border-slate-200">
          {faqs.map(([q, a], i) => (
            <details key={q} open={i === 0} className="group py-5">
              <summary className="cursor-pointer list-none flex justify-between gap-4 text-lg font-semibold text-slate-900">{q}<ArrowRight className="w-5 h-5 mt-1 shrink-0 text-teal-600 transition-transform group-open:rotate-90" /></summary>
              <p className="mt-3 max-w-2xl">{a}</p>
            </details>
          ))}
        </div>
      </section>

      <section id="contact-section" className={`${wrap} pb-20 scroll-mt-16`}>
        <h2 className={h2}>Visit or write to us</h2>
        <div className="mt-8 grid md:grid-cols-2 lg:grid-cols-[1fr_1fr_1.3fr] gap-5">
          <a href="https://maps.google.com/?q=Downtown+General+Hospital" target="_blank" rel="noreferrer" className="rounded-3xl bg-amber-300 text-teal-950 p-7 flex flex-col">
            <MapPin className="w-8 h-8" /><span className="mt-8 text-xl font-bold">Downtown General</span><span className="mt-2">123 Health Ave<br />(555) 100-2000<br />Open 24/7</span><span className="mt-auto pt-6 font-semibold underline">Open map</span>
          </a>
          <a href="https://maps.google.com/?q=Westside+Wellness+Hospital" target="_blank" rel="noreferrer" className="rounded-3xl bg-teal-600 text-white p-7 flex flex-col">
            <MapPin className="w-8 h-8" /><span className="mt-8 text-xl font-bold">Westside Wellness</span><span className="mt-2">456 Care Blvd<br />(555) 300-4000<br />8 AM to 10 PM</span><span className="mt-auto pt-6 font-semibold underline">Open map</span>
          </a>
          <form onSubmit={contact} className="rounded-3xl border border-slate-200 p-7 grid gap-4 md:col-span-2 lg:col-span-1">
            <label className="text-sm font-semibold text-slate-700">Email<input id="contact-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className={field} /></label>
            <label className="text-sm font-semibold text-slate-700">Message or feedback<textarea id="contact-message" required rows={3} value={message} onChange={(e) => setMessage(e.target.value)} className={`${field} h-auto py-3`} /></label>
            <button className="h-12 rounded-full bg-teal-600 hover:bg-teal-700 text-white font-semibold">Send message</button>
            {sent && <p role="status" className="text-teal-800 text-[15px]">{sent}</p>}
          </form>
        </div>
      </section>
    </div>
  );
}
