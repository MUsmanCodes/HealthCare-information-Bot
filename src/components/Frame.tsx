import React from 'react';
import { Ambulance, Clock, MapPin, MessageCircle } from 'lucide-react';
import { branches } from '../lib/hospital';
import { Clip } from './Media';

// Shared page layout: grey title band, white page with a watermark, and a help strip at the end.
export const panel = 'bg-white/75 text-slate-600 rounded-2xl border border-slate-300';
const marks = ['logo', 'paracetamol-500mg', '', 'digital-thermometer', 'first-aid-kit', '', 'antacid-syrup', 'amoxicillin-500mg', '', 'albuterol-inhaler', 'face-masks-50', ''];
export const Watermark = () => (
  <div aria-hidden className="fixed inset-0 overflow-hidden pointer-events-none opacity-[0.16] grayscale">
    <div className="absolute -inset-24 grid grid-cols-5 lg:grid-cols-8 gap-x-8 gap-y-10 content-start items-center justify-items-center -rotate-12">{Array.from({ length: 80 }, (_, i) => marks[(i + Math.floor(i / 8) * 2) % 12]).map((m, i) => m ? <img key={i} src={`media/${m}.webp`} alt="" className="w-28" /> : <b key={i} className="font-display font-normal text-2xl text-center text-black">Healthcare Bot</b>)}</div>
  </div>
);

type Fact = [value: string | number, name: string];
export const Page = ({ id, title, text, film, photo, facts = [], children }: { id: string; title: string; text?: string; film?: string; photo?: string; facts?: Fact[]; children: React.ReactNode }) => (
  <div id={`page-${id}`} className="relative min-h-[calc(100dvh-4rem)] text-base text-slate-600 flex flex-col">
    <div className="relative bg-pine text-white overflow-hidden grid lg:grid-cols-[1.25fr_1fr]">
      <div className="px-5 sm:px-8 py-9 lg:py-11"><h1 className="font-display text-4xl sm:text-5xl text-balance">{title}</h1>{text && <p className="mt-3 max-w-xl">{text}</p>}
        {facts.length > 0 && <dl className="mt-7 flex flex-wrap gap-x-10 gap-y-4">{facts.map(([v, n]) => <div key={n} className="border-l-2 border-gold pl-4"><dd className="text-2xl font-bold">{v}</dd><dt>{n}</dt></div>)}</dl>}</div>
      <div className="relative min-h-52 lg:[clip-path:polygon(12%_0,100%_0,100%_100%,0_100%)] bg-ink">{film ? <Clip name={film} label={title} className="absolute inset-0 w-full h-full object-cover" /> : <img src={photo || 'media/medicines.webp'} alt="" className="absolute inset-0 w-full h-full object-cover" />}</div>
    </div>
    <div className="w-full max-w-[100rem] mx-auto px-4 sm:px-6 lg:px-8 py-7">{children}</div>
    <ul className="relative mt-auto bg-ink text-white grid sm:grid-cols-2 xl:grid-cols-4">{([[Ambulance, 'Emergency', 'Call 1122 at any time', 'tel:1122'], [MessageCircle, 'Ask Aurora', 'English or Roman Urdu', '#chat'], [MapPin, 'Find a branch', branches.map((b) => b.name).join(', '), '#branches'], [Clock, 'Opening hours', 'E-11 all day, Wah to 10 PM', '#contact']] as [any, string, string, string][]).map(([Icon, t, x, to]) => <li key={t}><a href={to} className="flex items-center gap-4 px-6 py-5 h-full hover:bg-white/10"><Icon className="w-7 h-7 shrink-0 text-gold" /><span><b className="block">{t}</b>{x}</span></a></li>)}</ul>
  </div>
);
export const Panel = ({ title, children, className = '' }: { title: string; children: React.ReactNode; className?: string }) => <section className={`${panel} p-5 sm:p-6 ${className}`}><h2 className="text-lg font-bold text-slate-900 mb-4">{title}</h2>{children}</section>;
export const Steps = ({ items }: { items: [string, string][] }) => <ol className="grid gap-4">{items.map(([t, x], i) => <li key={t} className="flex gap-4"><b className="w-8 h-8 shrink-0 rounded-full bg-ink text-white grid place-items-center">{i + 1}</b><span><b className="block text-slate-900">{t}</b>{x}</span></li>)}</ol>;
