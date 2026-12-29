import React from 'react';
import { CalendarCheck, Clock, MapPin, MessageCircle } from 'lucide-react';
import { branches, doctors, labTests, medicines, photos, Review } from '../lib/hospital';
import { useList } from '../lib/useList';
import { DoctorCard, ReviewCard, ServiceCards, btn, line, main } from './Pages';

const h2 = 'text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 text-balance';
const wrap = 'max-w-6xl mx-auto px-4 sm:px-8';
const Ring = ({ c }: { c: string }) => <span aria-hidden className={`absolute w-6 h-6 rounded-full border-4 border-teal-500 ${c}`} />;
const All = ({ to, children }: { to: string; children: string }) => <a href={'#' + to} className="font-semibold text-teal-700 underline">{children}</a>;

export default function LandingPage() {
  const reviews = useList<Review>('reviews').sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 3);
  return (
    <div id="landing-page" className="bg-white text-slate-600 text-base">
      <section className="bg-linear-120 from-teal-100 via-white to-lime-100 overflow-hidden">
        <div className={`${wrap} py-12 lg:py-16 grid xl:grid-cols-2 gap-12 items-center`}>
          <div>
            <h1 className="text-[2.7rem] sm:text-6xl font-bold tracking-tight leading-[1.08] text-slate-900">Easily find<br />your <span className="text-teal-600">right doctor</span></h1>
            <p className="mt-5 text-lg max-w-md">Book a visit in Islamabad E-11 or Wah Cantt, order medicines, or ask Aurora about your symptoms.</p>
            <div className="mt-7 flex flex-wrap gap-3"><a href="#book" className={main}>Book a visit</a><a id="try-ai-btn" href="#chat" className={line}><MessageCircle className="w-5 h-5" />Chat with Aurora</a></div>
            <a href="#doctors" className="mt-8 flex items-center gap-4"><span className="flex -space-x-3">{doctors.map((d) => <img key={d.name} src={d.photo(96, 96)} alt="" className="w-12 h-12 rounded-full border-3 border-white object-cover bg-teal-200" />)}</span><span><b className="text-slate-900">{doctors.length} specialists</b><br />at {branches.length} branches</span></a>
          </div>
          <div className="relative mx-auto w-full max-w-md aspect-square">
            <div className="absolute inset-3 translate-x-4 translate-y-4 border-2 border-dashed border-teal-500 rounded-[58%_42%_38%_62%/48%_56%_44%_52%]" />
            <div className="absolute inset-3 bg-teal-500 rounded-[58%_42%_38%_62%/48%_56%_44%_52%] overflow-hidden"><img src={photos.doctor(900, 900)} alt="Smiling doctor in a white coat" className="w-full h-full object-cover" /></div>
            <img src={doctors[4].photo(360, 360)} alt="Doctor at her desk" className="absolute -left-2 bottom-0 w-36 h-36 sm:w-44 sm:h-44 rounded-full border-8 border-white object-cover bg-teal-200" /><Ring c="top-6 left-2" /><Ring c="bottom-2 right-10" />
          </div>
        </div>
      </section>
      <div className="bg-teal-500 text-white"><div className={`${wrap} py-6 grid grid-cols-2 lg:grid-cols-4 gap-6 text-center`}>{[[doctors.length, 'Specialist doctors', 'doctors'], [branches.length, 'Hospital branches', 'branches'], [medicines.length, 'Pharmacy items', 'pharmacy'], [labTests.length, 'Lab tests', 'lab']].map(([n, t, to]) => <a key={t} href={'#' + to} className="hover:underline"><b className="block text-4xl">{n}</b><span className="font-semibold">{t}</span></a>)}</div></div>

      <section className={`${wrap} py-16`}><h2 className={`${h2} mb-8`}>Comprehensive <span className="text-teal-600">healthcare</span> services</h2><ServiceCards /></section>

      <section className={wrap}><div className="overflow-hidden rounded-3xl bg-teal-500 text-white grid md:grid-cols-2"><div className="p-8 sm:p-12"><h2 className="text-3xl sm:text-4xl font-bold leading-tight">Easy online appointment booking</h2><p className="mt-3 text-lg font-medium">No login needed. Choose your own time.</p><a href="#book" className={`${btn} mt-6 bg-white text-teal-800 hover:bg-teal-50`}>Book now</a></div><img src={photos.booking(900, 700)} alt="Doctor waiting at his desk" loading="lazy" className="w-full h-72 md:h-full object-cover md:rounded-l-[10rem] bg-teal-700" /></div></section>

      <section className={`${wrap} py-16`}><div className="mb-8 flex flex-wrap items-end justify-between gap-4"><h2 className={h2}>Experts for <span className="text-teal-600">your health</span></h2><All to="doctors">See all doctors</All></div><div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-5">{doctors.slice(0, 3).map((d) => <DoctorCard key={d.name} d={d} />)}</div></section>

      <section className="bg-lime-50 py-16"><div className={wrap}>
        <h2 className={`${h2} text-center`}>Simple, clear and patient focused</h2>
        <img src={photos.checkup(1400, 620)} alt="Doctor checking a patient's blood pressure" loading="lazy" className="mt-8 w-full h-72 sm:h-96 object-cover rounded-3xl bg-teal-200" />
        <ol className="-mt-14 relative px-3 sm:px-8 grid sm:grid-cols-2 xl:grid-cols-4 gap-4">{[['Choose a doctor', 'Compare timings and fees.', 'doctors'], ['Pick a time', 'Only free times are shown.', 'book'], ['Get your token', 'Save it to Gmail or Calendar.', 'book'], ['Reach the branch', 'Open live directions.', 'branches']].map(([t, x, to], i) => <li key={t}><a href={'#' + to} className="block h-full bg-white rounded-2xl p-5 shadow-lg shadow-teal-900/10 hover:outline-2 outline-teal-500"><b className="text-teal-600">{i + 1}</b><b className="mt-2 block text-slate-900">{t}</b>{x}</a></li>)}</ol>
        <div className="mt-12 grid lg:grid-cols-3 gap-5">
          <div className="rounded-3xl bg-lime-300 text-teal-950 p-7"><p className="flex items-center gap-3 text-xl font-bold"><Clock className="w-7 h-7" />Opening hours</p>{branches.map((b) => <p key={b.name} className="mt-4"><b>{b.name}</b><br />{b.hours}</p>)}</div>
          <div className="rounded-3xl bg-teal-500 text-white p-7"><p className="flex items-center gap-3 text-xl font-bold"><MapPin className="w-7 h-7" />Our locations</p>{branches.map((b) => <p key={b.name} className="mt-4 font-medium">{b.address}<br /><a href={b.map} target="_blank" rel="noreferrer" className="underline font-bold">Get directions</a></p>)}</div>
          <div className="rounded-3xl bg-teal-900 text-white p-7 flex flex-col"><p className="flex items-center gap-3 text-xl font-bold"><CalendarCheck className="w-7 h-7" />Appointments</p><p className="mt-4 mb-5">See, check or cancel your visits, tests and orders in one place.</p><a href="#appointments" className={`${btn} mt-auto self-start bg-white text-teal-900`}>My appointments</a></div>
        </div>
      </div></section>

      <section className={`${wrap} py-16`}><div className="mb-8 flex flex-wrap items-end justify-between gap-4"><h2 className={h2}>What patients <span className="text-teal-600">say</span></h2><All to="reviews">All reviews</All></div><ul className="grid md:grid-cols-3 gap-5">{reviews.map((r) => <ReviewCard key={r.id} r={r} />)}</ul></section>

      <footer className="bg-teal-950 text-teal-100"><div className={`${wrap} py-10 grid sm:grid-cols-3 gap-8`}><p><b className="text-white text-lg">Healthcare Bot</b><br />Doctors, pharmacy, lab and AI chat in one place.</p><p className="flex flex-col gap-2 underline"><a href="#book">Book a visit</a><a href="#branches">Branches and map</a><a href="#faq">FAQs</a></p><p>Demo project. The hospital, doctors, records and sample reviews are not real. Photos: Unsplash. In an emergency call 1122.</p></div></footer>
    </div>
  );
}
