import React, { useState } from 'react';
import { Clock, HeartPulse, LogIn, MapPin, Menu, Phone, X } from 'lucide-react';
import { ActiveTab, UserProfile } from '../types';

const links: [string, string][] = [
  ['Services', 'services'],
  ['Doctors', 'doctors'],
  ['Plans', 'pricing-section'],
  ['FAQs', 'faq-section'],
  ['Contact', 'contact-section'],
];

interface Props {
  user: UserProfile | null;
  activeTab: ActiveTab;
  onTab: (tab: ActiveTab) => void;
}

export default function SiteHeader({ user, activeTab, onTab }: Props) {
  const [open, setOpen] = useState(false);
  const tab = (t: ActiveTab) => { setOpen(false); onTab(t); window.scrollTo(0, 0); };
  const section = (id: string) => {
    setOpen(false);
    onTab('landing');
    setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' }), 80);
  };
  const item = (on: boolean) => `px-2.5 py-2 rounded-full text-[15px] text-left transition-colors ${on ? 'text-teal-700 font-semibold bg-teal-50' : 'text-slate-600 hover:text-teal-700'}`;
  const menu = (
    <>
      <button className={item(activeTab === 'landing')} onClick={() => tab('landing')}>Home</button>
      <button className={item(activeTab === 'chat')} onClick={() => tab('chat')}>Chat</button>
      {links.map(([name, id]) => <button key={id} className={item(false)} onClick={() => section(id)}>{name}</button>)}
      <button className={item(false)} onClick={() => tab('appointments')}>Appointments</button>
      {user?.role === 'admin' && <button className={item(activeTab === 'admin')} onClick={() => tab('admin')}>Management</button>}
    </>
  );
  return (
    <>
      {activeTab === 'landing' && (
        <div className="bg-teal-600 text-white text-sm">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-2 flex flex-wrap items-center gap-x-6 gap-y-1">
            <span className="flex items-center gap-2"><Phone className="w-4 h-4 text-lime-300" />(555) 100-2000</span>
            <span className="hidden sm:flex items-center gap-2"><MapPin className="w-4 h-4 text-lime-300" />123 Health Ave, Downtown Core</span>
            <span className="flex items-center gap-2 sm:ml-auto"><Clock className="w-4 h-4 text-lime-300" />Downtown branch open 24/7</span>
          </div>
        </div>
      )}
      <header className="sticky top-0 z-50 bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <button id="brand-logo" onClick={() => tab('landing')} className="flex items-center gap-2.5 shrink-0 text-left">
            <span className="w-9 h-9 rounded-xl bg-teal-600 text-white grid place-items-center"><HeartPulse className="w-5 h-5" /></span>
            <span className="text-lg font-bold text-slate-900 leading-none">Healthcare Bot</span>
          </button>
          <nav className="hidden lg:flex items-center">{menu}</nav>
          <div className="flex items-center gap-2 shrink-0">
            {user ? (
              <button id="nav-profile-btn" onClick={() => tab('profile')} className="flex items-center gap-2 text-[15px] font-semibold text-slate-800">
                <span className="w-9 h-9 rounded-full bg-teal-100 text-teal-800 grid place-items-center text-sm font-bold">{(user.displayName || 'US').slice(0, 2).toUpperCase()}</span>
                <span className="hidden sm:inline max-w-32 truncate">{user.displayName}</span>
              </button>
            ) : (
              <button id="nav-signin-btn" onClick={() => tab('profile')} className="flex items-center gap-2 px-3 py-2 text-[15px] font-semibold text-slate-700 hover:text-teal-700"><LogIn className="w-4 h-4" />Sign In</button>
            )}
            <button onClick={() => section('book')} className="hidden sm:block px-5 py-2.5 rounded-full bg-teal-600 hover:bg-teal-700 text-white text-[15px] font-semibold">Book a visit</button>
            <button onClick={() => setOpen(!open)} aria-label="Menu" aria-expanded={open} className="lg:hidden w-11 h-11 grid place-items-center text-slate-700">{open ? <X /> : <Menu />}</button>
          </div>
        </div>
        {open && <nav className="lg:hidden border-t border-slate-200 bg-white px-4 py-3 flex flex-col">{menu}</nav>}
      </header>
    </>
  );
}

export function SiteFooter({ onTab }: { onTab: (tab: ActiveTab) => void }) {
  return (
    <footer id="global-footer" className="bg-teal-950 text-teal-100 text-[15px]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 grid sm:grid-cols-3 gap-8">
        <div>
          <p className="text-white text-lg font-bold">Healthcare Information Bot</p>
          <p className="mt-2 max-w-xs">Doctor timings, branches, medicines and booking tokens in one chat.</p>
        </div>
        <div className="flex flex-col items-start gap-2">
          <button className="hover:text-white" onClick={() => onTab('chat')}>Chat Assistant</button>
          <button className="hover:text-white" onClick={() => onTab('profile')}>My account</button>
        </div>
        <p>This is a demo project. The hospital, doctors and tokens are not real. Photos: Unsplash. In an emergency, call your local emergency number.</p>
      </div>
      <p className="border-t border-white/10 py-5 text-center text-sm">© 2026 Healthcare Information Bot</p>
    </footer>
  );
}
