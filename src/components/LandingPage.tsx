import React, { useEffect, useRef, useState } from 'react';
import { MessageCircle, Navigation, Pause, Play } from 'lucide-react';
import { branches, doctors, medicines, photos, Review, rs } from '../lib/hospital';
import { useList } from '../lib/useList';
import { ReviewCard, ServiceCards, bookDoctor, btn } from './Pages';
import { Arrows, Clip, Logo, calm, medicineImage } from './Media';

const h2 = 'font-display text-4xl sm:text-5xl leading-tight text-balance';
const more = 'inline-flex min-h-11 items-center underline underline-offset-8 decoration-1 hover:decoration-2';
const pad = 'px-5 sm:px-10 lg:px-14';
const cover = 'absolute inset-0 w-full h-full object-cover';
const slides: { clip?: string; img?: string; label: string }[] = [
  { clip: 'care', label: 'Doctor talking with a patient' }, { img: photos.doctor(1700, 1100), label: 'Smiling doctor in a white coat' }, { clip: 'tablets', label: 'Tablets turning slowly' },
  { clip: 'pharmacist', label: 'Pharmacist checking a medicine' }, { img: photos.checkup(1700, 1100), label: 'Doctor checking blood pressure' },
];

function Hero() {
  const [at, setAt] = useState(0);
  const [on, setOn] = useState(() => !calm());
  useEffect(() => { if (!on) return; const t = setTimeout(() => setAt((at + 1) % slides.length), 6000); return () => clearTimeout(t); }, [at, on]);
  return (
    <section className="relative text-white h-[calc(100svh-4rem)] lg:h-[calc(100svh-5rem)] min-h-130 overflow-hidden bg-ink">
      {slides.map((s, i) => <div key={s.label} aria-hidden={i !== at} className={`absolute inset-0 transition-opacity duration-1000 ${i === at ? 'opacity-100' : 'opacity-0'}`}>{s.clip ? <Clip name={s.clip} label={s.label} active={i === at && on} className={cover} /> : <img src={s.img} alt={s.label} className={`${cover} ${i === at ? 'zoom' : ''}`} />}</div>)}
      <div className="absolute inset-0 bg-linear-to-t from-ink via-ink/45 to-ink/15" />
      <div className={`absolute inset-x-0 bottom-0 ${pad} pb-10 flex flex-wrap items-end justify-between gap-8`}>
        <div className="max-w-2xl"><h1 className="font-display text-5xl sm:text-6xl xl:text-7xl leading-[1.05] text-balance">Good care, close to home</h1>
          <div className="mt-7 flex flex-wrap gap-3"><a href="#book" className={`${btn} bg-cream text-ink hover:bg-white`}>Book a visit</a><a id="try-ai-btn" href="#chat" className={`${btn} border border-cream text-cream hover:bg-cream/15`}><MessageCircle className="w-5 h-5" />Chat with Aurora</a></div></div>
        <div className="flex items-center gap-1"><button aria-label={on ? 'Pause slides' : 'Play slides'} onClick={() => setOn(!on)} className="w-11 h-11 grid place-items-center">{on ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}</button>{slides.map((s, i) => <button key={s.label} aria-label={`Slide ${i + 1}`} aria-current={i === at} onClick={() => setAt(i)} className="w-6 h-11 grid place-items-center"><span className={`w-0.5 transition-all ${i === at ? 'h-6 bg-gold' : 'h-3.5 bg-cream/60'}`} /></button>)}</div>
      </div>
    </section>
  );
}

// Portraits that move by themselves and turn in 3D while they cross the screen.
function DoctorStrip() {
  const row = useRef<HTMLUListElement>(null);
  const [at, setAt] = useState(0);
  const [hold, setHold] = useState(calm);
  const go = (n: number) => { const i = (n + doctors.length) % doctors.length; const r = row.current!; r.scrollTo({ left: i * (r.children[1] as HTMLElement).offsetLeft - i * (r.children[0] as HTMLElement).offsetLeft, behavior: 'smooth' }); setAt(i); };
  useEffect(() => { if (hold) return; const t = setInterval(() => { const b = row.current!.getBoundingClientRect(); if (b.top < innerHeight && b.bottom > 0) go(at + 1); }, 3200); return () => clearInterval(t); }, [at, hold]);
  return (
    <section className="bg-mist py-20 overflow-hidden" onPointerEnter={() => setHold(true)} onPointerLeave={() => setHold(calm())} onFocus={() => setHold(true)} onBlur={() => setHold(calm())}>
      <div className={`${pad} flex flex-wrap items-end justify-between gap-4`}><h2 className={h2}>Meet the doctors</h2><Arrows at={at} of={doctors.length} go={(s) => go(at + s)} /></div>
      <ul ref={row} className={`relative mt-10 flex gap-5 overflow-x-auto snap-x scroll-px-5 sm:scroll-px-10 lg:scroll-px-14 [scrollbar-width:none] ${pad}`}>{doctors.map((d) => (
        <li key={d.name} className="snap-start shrink-0 w-64 sm:w-76 perspective-distant"><button onClick={() => bookDoctor(d.name)} className="turn group block w-full text-left"><span className="block overflow-hidden rounded-t-full"><img src={d.photo(620, 800)} alt={d.name} loading="lazy" className="w-full aspect-[3/4] object-cover bg-pine transition-transform duration-700 group-hover:scale-105" /></span><span className="mt-4 block border-t border-slate-400 pt-3"><b className="font-display font-normal text-2xl block">{d.name}</b><span className="block text-slate-600">{d.role}, {d.branch}</span><span className="block mt-1 font-semibold text-teal-700">{d.fee}, book now</span></span></button></li>))}</ul>
      <p className={`${pad} mt-8`}><a href="#doctors" className={more}>All doctors and timings</a></p>
    </section>
  );
}

const films = [
  ['paracetamol', 'Paracetamol', 'For pain and fever. Many cold medicines already contain it, so check the pack before taking two together.', 'pharmacy', 'Order for pickup'],
  ['pressure', 'Blood pressure', 'High pressure often has no symptoms. A short check at the branch tells you where you stand.', 'book', 'Book a checkup'],
  ['lab', 'Lab tests', 'Twelve common tests, with the price and how to prepare for each one.', 'lab', 'See the tests'],
];
function Films() {
  const [at, setAt] = useState(0);
  const [name, title, text, to, action] = films[at];
  return (
    <section className="relative text-white h-[86svh] min-h-130 overflow-hidden bg-ink">
      <Clip key={name} name={name} label={title} controls className="fade absolute! inset-0 [&_div]:left-auto [&_div]:right-5 [&_div]:top-5 [&_div]:bottom-auto" />
      <div className="absolute inset-0 pointer-events-none bg-linear-to-t from-ink via-ink/40 to-transparent" />
      <div className={`absolute inset-x-0 bottom-0 ${pad} pb-8 flex flex-wrap items-end justify-between gap-6`}><div key={name} className="fade max-w-xl"><h2 className={h2}>{title}</h2><p className="mt-3 text-lg">{text}</p><p className="mt-3 flex gap-6"><a href={'#' + to} className={more}>{action}</a><a href="#videos" className={more}>All videos</a></p></div><Arrows at={at} of={films.length} go={(s) => setAt((at + s + films.length) % films.length)} /></div>
    </section>
  );
}

function BranchMap() {
  const [i, setI] = useState(0);
  const b = branches[i];
  return (
    <section className="relative bg-ink text-white"><iframe key={b.name} title={`Map of ${b.name}`} src={b.embed} loading="lazy" className="block w-full h-[72svh] min-h-120 border-0" />
      <div className="lg:absolute lg:left-14 lg:bottom-14 lg:w-96 lg:rounded-2xl bg-ink p-7"><div className="grid grid-cols-2 rounded-lg bg-cream/10 p-1">{branches.map((x, k) => <button key={x.name} aria-pressed={k === i} onClick={() => setI(k)} className={`h-11 rounded-md ${k === i ? 'bg-cream text-ink font-semibold' : ''}`}>{x.name}</button>)}</div><p className="mt-5 text-lg">{b.address}</p><p className="text-cream/80">{b.hours}</p><a href={b.map} target="_blank" rel="noreferrer" className={`${btn} mt-5 bg-cream text-ink hover:bg-white`}><Navigation className="w-5 h-5" />Get directions</a></div>
    </section>
  );
}

export default function LandingPage() {
  const reviews = useList<Review>('reviews').sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 3);
  return (
    <div id="landing-page" className="bg-white text-slate-900 text-base">
      <Hero />
      <section className={`${pad} bg-white py-20 text-center`}><p className="rise mx-auto max-w-4xl font-display text-2xl sm:text-[2rem] leading-snug text-balance">{doctors.length} specialists see patients in Islamabad E-11 and Wah Cantt. Pick a doctor, choose a free time, and get your token before you leave home.</p><a href="#book" className={`${more} mt-7`}>See free times</a></section>
      <DoctorStrip />
      <Films />
      <section className={`${pad} bg-cream text-ink py-20`}>
        <h2 className={`${h2} text-center`}>From our pharmacy</h2>
        <ul className="mt-12 grid grid-cols-2 xl:grid-cols-4 gap-x-6 gap-y-12">{medicines.filter((_, i) => [0, 1, 3, 10, 11, 12, 13, 15].includes(i)).map((m) => (
          <li key={m.name} className="rise"><a href="#pharmacy" className="group block"><span className="block rounded-full bg-mist aspect-square perspective-near"><img src={medicineImage(m.name)} alt={m.name} loading="lazy" className="float3d w-full h-full object-contain p-[9%]" /></span><span className="mt-5 block border-t border-ink/50 pt-3"><b className="font-display font-normal text-xl sm:text-2xl block">{m.name}</b>{m.kind}, {rs(m.price)}</span></a></li>))}</ul>
        <p className="mt-12 text-center"><a href="#pharmacy" className={`${btn} bg-ink text-cream hover:bg-pine`}>Open the pharmacy</a></p>
      </section>
      <section className={`${pad} bg-cream pb-20`}><h2 className={`${h2} text-ink mb-8`}>What you can do here</h2><ServiceCards /></section>
      <BranchMap />
      <section className={`${pad} bg-mist py-20`}><div className="mb-8 flex flex-wrap items-end justify-between gap-4"><h2 className={h2}>What patients say</h2><a href="#reviews" className={more}>All reviews</a></div><ul className="grid md:grid-cols-3 gap-5">{reviews.map((r) => <ReviewCard key={r.id} r={r} />)}</ul></section>
      <footer className={`${pad} py-16 text-center bg-ink text-white`}><Logo big /><p className="mt-8 flex flex-wrap justify-center gap-x-8">{[['Book a visit', 'book'], ['Branches and map', 'branches'], ['FAQs', 'faq'], ['Contact', 'contact']].map(([t, to]) => <a key={to} href={'#' + to} className={more}>{t}</a>)}</p><p className="mt-8 mx-auto max-w-2xl text-cream/75">Demo project. The hospital, doctors, records and sample reviews are not real. Photos: Unsplash. Videos: Pexels. In an emergency call 1122.</p></footer>
    </div>
  );
}
