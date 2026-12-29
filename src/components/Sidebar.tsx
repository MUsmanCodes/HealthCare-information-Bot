import React, { useState } from 'react';
import { CalendarCheck, CircleHelp, HeartPulse, Home, LayoutDashboard, Mail, Menu, MessageCircle, Stethoscope, Tag, UserRound, X } from 'lucide-react';
import { ActiveTab, UserProfile } from '../types';

interface Props { user: UserProfile | null; activeTab: ActiveTab; onTab: (tab: ActiveTab) => void }

// Left menu for the chat, appointments, account and management pages.
export default function Sidebar({ user, activeTab, onTab }: Props) {
  const [open, setOpen] = useState(false);
  const go = (tab: ActiveTab, id?: string) => {
    setOpen(false);
    onTab(tab);
    if (id) setTimeout(() => document.getElementById(id)?.scrollIntoView(), 80);
    else window.scrollTo(0, 0);
  };
  const items: [any, string, ActiveTab, string?][] = [
    [Home, 'Home', 'landing'],
    [MessageCircle, 'Chat Assistant', 'chat'],
    [CalendarCheck, 'My Appointments', 'appointments'],
    ...(user?.role === 'admin' ? [[LayoutDashboard, 'Management', 'admin'] as [any, string, ActiveTab]] : []),
    [HeartPulse, 'Services', 'landing', 'services'],
    [Stethoscope, 'Doctors', 'landing', 'doctors'],
    [Tag, 'Plans', 'landing', 'pricing-section'],
    [CircleHelp, 'FAQs', 'landing', 'faq-section'],
    [Mail, 'Contact', 'landing', 'contact-section'],
  ];
  const logo = (
    <button onClick={() => go('landing')} className="brand flex items-center gap-2.5 text-lg font-bold text-slate-900">
      <span className="w-9 h-9 rounded-xl bg-teal-600 text-white grid place-items-center"><HeartPulse className="w-5 h-5" /></span>Healthcare Bot
    </button>
  );
  return (
    <>
      <div className="lg:hidden fixed inset-x-0 top-0 h-14 z-40 bg-white border-b border-slate-200 px-4 flex items-center justify-between">
        {logo}
        <button onClick={() => setOpen(true)} aria-label="Menu" className="w-11 h-11 grid place-items-center text-slate-700"><Menu /></button>
      </div>
      {open && <div className="lg:hidden fixed inset-0 z-40 bg-slate-900/50" onClick={() => setOpen(false)} />}
      <aside id="sidebar" className={`fixed inset-y-0 left-0 z-50 w-72 bg-white border-r border-slate-200 flex flex-col transition-transform lg:translate-x-0 lg:visible ${open ? '' : '-translate-x-full invisible'}`}>
        <div className="h-16 shrink-0 px-5 flex items-center justify-between">
          {logo}
          <button onClick={() => setOpen(false)} aria-label="Close menu" className="lg:hidden text-slate-500"><X /></button>
        </div>
        <nav className="px-3 pb-3 shrink-0">
          {items.map(([Icon, name, tab, id]) => {
            const on = tab === activeTab && !id;
            return (
              <button key={name} onClick={() => go(tab, id)} aria-current={on ? 'page' : undefined}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-[15px] ${on ? 'bg-teal-600 text-white font-semibold' : 'text-slate-600 hover:bg-teal-50 hover:text-teal-800'}`}>
                <Icon className="w-5 h-5 shrink-0" />{name}
              </button>
            );
          })}
        </nav>
        <div id="sidebar-slot" className="flex-1 min-h-0 flex flex-col border-t border-slate-200 empty:border-0" onClick={(e) => { if ((e.target as HTMLElement).closest('[data-close]')) setOpen(false); }} />
        <button id="nav-profile-btn" onClick={() => go('profile')} className="shrink-0 border-t border-slate-200 p-4 flex items-center gap-3 text-left hover:bg-teal-50">
          <span className="w-10 h-10 rounded-full bg-teal-100 text-teal-800 grid place-items-center font-bold">{user ? (user.displayName || 'US').slice(0, 2).toUpperCase() : <UserRound className="w-5 h-5" />}</span>
          <span className="min-w-0"><span className="block font-semibold text-slate-900 truncate">{user ? user.displayName : 'Sign In'}</span><span className="block text-sm text-slate-500 truncate">{user ? user.email : 'Save chats and bookings'}</span></span>
        </button>
      </aside>
    </>
  );
}
