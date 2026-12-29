import React, { useState } from 'react';
import { Ambulance, CalendarCheck, CalendarPlus, CircleHelp, FlaskConical, HeartPulse, Home, LayoutDashboard, Mail, MapPin, Menu, MessageCircle, Pill, Star, Stethoscope, Tag, UserRound, X } from 'lucide-react';
import { ActiveTab, UserProfile } from '../types';

// Left menu of the whole website. Every item is its own page with its own address (#doctors, #pharmacy, ...).
const menu: [any, string, ActiveTab][] = [
  [Home, 'Home', 'landing'], [MessageCircle, 'Chat Assistant', 'chat'], [CalendarPlus, 'Book a Visit', 'book'], [CalendarCheck, 'My Appointments', 'appointments'], [LayoutDashboard, 'Management', 'admin'],
  [HeartPulse, 'Services', 'services'], [Stethoscope, 'Doctors', 'doctors'], [Pill, 'Pharmacy', 'pharmacy'], [FlaskConical, 'Lab Tests', 'lab'], [MapPin, 'Branches and Map', 'branches'],
  [Star, 'Reviews', 'reviews'], [Tag, 'Plans', 'pricing'], [CircleHelp, 'FAQs', 'faq'], [Mail, 'Contact', 'contact'],
];

export default function Sidebar({ user, activeTab }: { user: UserProfile | null; activeTab: ActiveTab }) {
  const [open, setOpen] = useState(false);
  const logo = <a href="#landing" onClick={() => setOpen(false)} className="flex items-center gap-2.5 text-lg font-bold text-slate-900"><span className="w-9 h-9 rounded-xl bg-teal-600 text-white grid place-items-center"><HeartPulse className="w-5 h-5" /></span>Healthcare Bot</a>;
  return (
    <>
      <div className="lg:hidden fixed inset-x-0 top-0 h-14 z-40 bg-white border-b border-slate-200 px-4 flex items-center justify-between">{logo}<button onClick={() => setOpen(true)} aria-label="Menu" className="w-11 h-11 grid place-items-center text-slate-700"><Menu /></button></div>
      {open && <div className="lg:hidden fixed inset-0 z-40 bg-slate-900/50" onClick={() => setOpen(false)} />}
      <aside id="sidebar" className={`fixed inset-y-0 left-0 z-50 w-72 bg-white border-r border-slate-200 flex flex-col transition-transform lg:translate-x-0 lg:visible ${open ? '' : '-translate-x-full invisible'}`}>
        <div className="h-16 shrink-0 px-5 flex items-center justify-between">{logo}<button onClick={() => setOpen(false)} aria-label="Close menu" className="lg:hidden text-slate-500"><X /></button></div>
        <div className="flex-1 min-h-0 overflow-y-auto">
          <nav className="px-3 pb-3">
            {menu.filter(([, , t]) => t !== 'admin' || user?.role === 'admin').map(([Icon, name, tab]) => (
              <a key={tab} href={'#' + tab} onClick={() => setOpen(false)} aria-current={tab === activeTab ? 'page' : undefined} className={`flex items-center gap-3 px-3 py-[0.45rem] rounded-xl text-[15px] ${tab === activeTab ? 'bg-teal-600 text-white font-semibold' : 'text-slate-600 hover:bg-teal-50 hover:text-teal-800'}`}><Icon className="w-5 h-5 shrink-0" />{name}</a>
            ))}
          </nav>
          <div id="sidebar-slot" className="border-t border-slate-200 empty:border-0" onClick={(e) => { if ((e.target as HTMLElement).closest('[data-close]')) setOpen(false); }} />
        </div>
        <a href="tel:1122" className="shrink-0 mx-3 mb-3 px-4 py-2 rounded-xl bg-red-50 text-red-800 font-semibold flex items-center gap-3"><Ambulance className="w-5 h-5" />Emergency: call 1122</a>
        <a id="nav-profile-btn" href="#profile" onClick={() => setOpen(false)} className="shrink-0 border-t border-slate-200 px-4 py-3 flex items-center gap-3 hover:bg-teal-50">
          <span className="w-10 h-10 shrink-0 rounded-full bg-teal-100 text-teal-800 grid place-items-center font-bold">{user ? (user.displayName || 'US').slice(0, 2).toUpperCase() : <UserRound className="w-5 h-5" />}</span>
          <span className="min-w-0"><b className="block text-slate-900 truncate">{user ? user.displayName : 'Sign In'}</b><span className="block text-sm text-slate-500 truncate">{user ? user.email : 'Save chats and bookings'}</span></span>
        </a>
      </aside>
    </>
  );
}
