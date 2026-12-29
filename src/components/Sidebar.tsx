import React, { useEffect, useState } from 'react';
import { Ambulance, CalendarCheck, CalendarPlus, CircleHelp, CirclePlay, FlaskConical, HeartPulse, Home, LayoutDashboard, Mail, MapPin, Menu, MessageCircle, Pill, Star, Stethoscope, Tag, UserRound, X } from 'lucide-react';
import { ActiveTab, UserProfile } from '../types';
import { Logo } from './Media';
import { Watermark } from './Frame';

// Top bar with the logo in the centre, and the left menu. Every item is its own page (#doctors, #pharmacy, ...).
const menu: [any, string, ActiveTab][] = [
  [Home, 'Home', 'landing'], [MessageCircle, 'Chat Assistant', 'chat'], [CalendarPlus, 'Book a Visit', 'book'], [CalendarCheck, 'My Appointments', 'appointments'], [LayoutDashboard, 'Management', 'admin'],
  [HeartPulse, 'Services', 'services'], [Stethoscope, 'Doctors', 'doctors'], [Pill, 'Pharmacy', 'pharmacy'], [CirclePlay, 'Health Videos', 'videos'], [FlaskConical, 'Lab Tests', 'lab'], [MapPin, 'Branches and Map', 'branches'],
  [Star, 'Reviews', 'reviews'], [Tag, 'Plans', 'pricing'], [CircleHelp, 'FAQs', 'faq'], [Mail, 'Contact', 'contact'],
];
const wide = () => window.matchMedia('(min-width: 1024px)').matches;

export default function Sidebar({ user, activeTab, children }: { user: UserProfile | null; activeTab: ActiveTab; children: React.ReactNode }) {
  const [open, setOpen] = useState(wide);
  useEffect(() => { const m = window.matchMedia('(min-width: 1024px)'); const f = () => setOpen(m.matches); m.addEventListener('change', f); return () => m.removeEventListener('change', f); }, []);
  const picked = () => { if (!wide()) setOpen(false); };
  return (
    <>
      <header className="fixed inset-x-0 top-0 z-50 h-16 lg:h-20 px-4 lg:px-6 grid grid-cols-[1fr_auto_1fr] items-center bg-ink text-cream border-b border-cream/10">
        <button onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="sidebar" aria-label={open ? 'Close menu' : 'Open menu'} className="w-11 h-11 -ml-2 grid place-items-center hover:text-gold">{open ? <X /> : <Menu />}</button>
        <a href="#landing" aria-label="Healthcare Bot, home"><Logo /></a>
        <a href="#book" className="justify-self-end underline underline-offset-8 decoration-1 hover:text-gold"><span className="hidden sm:inline">Book a visit</span><span className="sm:hidden">Book</span></a>
      </header>
      {open && <div className="lg:hidden fixed inset-0 z-40 bg-black/60" onClick={() => setOpen(false)} />}
      <aside id="sidebar" className={`fixed bottom-0 top-16 lg:top-20 left-0 z-40 w-68 max-w-[86vw] bg-ink text-cream border-r border-cream/10 flex flex-col transition-[translate,visibility] duration-300 ${open ? '' : '-translate-x-full invisible'}`}>
        <div className="flex-1 min-h-0 overflow-y-auto py-3">
          <div id="sidebar-slot" className="mx-3 mb-3 max-h-60 overflow-y-auto rounded-2xl bg-cream text-slate-700 empty:hidden" onClick={(e) => { if ((e.target as HTMLElement).closest('[data-close]')) picked(); }} />
          <nav className="px-3 pb-3">
            {menu.filter(([, , t]) => t !== 'admin' || user?.role === 'admin').map(([Icon, name, tab]) => (
              <a key={tab} href={'#' + tab} onClick={picked} aria-current={tab === activeTab ? 'page' : undefined} className={`flex items-center gap-3 px-3 py-[0.42rem] rounded-lg text-[15px] ${tab === activeTab ? 'bg-cream text-ink font-semibold' : 'text-cream/85 hover:bg-cream/10 hover:text-cream'}`}><Icon className="w-5 h-5 shrink-0" />{name}</a>
            ))}
          </nav>
        </div>
        <a href="tel:1122" className="shrink-0 mx-3 my-2 px-4 py-2 rounded-lg bg-red-700 text-white font-semibold flex items-center gap-3"><Ambulance className="w-5 h-5" />Emergency: call 1122</a>
        <a id="nav-profile-btn" href="#profile" onClick={picked} className="shrink-0 border-t border-cream/10 px-4 py-3 flex items-center gap-3 hover:bg-cream/10">
          <span className="w-10 h-10 shrink-0 rounded-full bg-cream text-ink grid place-items-center font-bold">{user ? (user.displayName || 'US').slice(0, 2).toUpperCase() : <UserRound className="w-5 h-5" />}</span>
          <span className="min-w-0"><b className="block truncate">{user ? user.displayName : 'Sign In'}</b><span className="block text-sm text-cream/70 truncate">{user ? 'Account and sign out' : 'Save chats and bookings'}</span></span>
        </a>
      </aside>
      <main className={`relative flex-1 bg-white pt-16 lg:pt-20 transition-[padding] duration-300 ${open ? 'lg:pl-68' : ''}`}>{activeTab !== 'landing' && <Watermark />}{children}</main>
    </>
  );
}
