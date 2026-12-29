/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from './lib/firebase';
import { apiFetch } from './pages-version/api';
import { UserProfile, ActiveTab } from './types';
import LandingPage from './components/LandingPage';
import ChatInterface from './components/ChatInterface';
import UserProfileComponent from './components/UserProfile';
import AdminDashboard from './components/AdminDashboard';
import { 
  Heart, 
  Stethoscope, 
  MessageSquare, 
  User, 
  Settings, 
  ShieldAlert, 
  Home, 
  Crown, 
  LogOut 
} from 'lucide-react';

export default function App() {
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [activeTab, setActiveTab] = useState<ActiveTab>('landing');
  const [authLoading, setAuthLoading] = useState(true);

  // Sync Session and Firebase Auth State
  useEffect(() => {
    let active = true;

    const checkCustomAuth = async () => {
      const token = localStorage.getItem('healthcare_auth_token');
      if (token) {
        try {
          const res = await apiFetch('/api/auth/me', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ token })
          });
          const data = await res.json();
          if (active) {
            if (res.ok && data.user) {
              setCurrentUser(data.user);
              // Ensure anonymous firebase authentication is active
              import('firebase/auth').then(async ({ signInAnonymously }) => {
                if (!auth.currentUser) {
                  await signInAnonymously(auth);
                }
              });
              setAuthLoading(false);
              return true;
            } else {
              localStorage.removeItem('healthcare_auth_token');
            }
          }
        } catch (err) {
          console.error('Error fetching patient session:', err);
        }
      }
      return false;
    };

    const initAuth = async () => {
      setAuthLoading(true);
      const customAuthActive = await checkCustomAuth();
      if (customAuthActive) return;

      // Fallback to normal Firebase Auth observer (Google Sign In)
      const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
        if (!active) return;
        setAuthLoading(true);
        if (firebaseUser) {
          // If the firebaseUser is anonymous and we don't have custom user profile, ignore it as it's a transient state
          if (firebaseUser.isAnonymous && !localStorage.getItem('healthcare_auth_token')) {
            setCurrentUser(null);
            setAuthLoading(false);
            return;
          }

          try {
            const docRef = doc(db, 'users', firebaseUser.uid);
            const docSnap = await getDoc(docRef);
            
            if (docSnap.exists()) {
              setCurrentUser(docSnap.data() as UserProfile);
            } else {
              setCurrentUser({
                uid: firebaseUser.uid,
                email: firebaseUser.email || '',
                displayName: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Patient',
                createdAt: new Date().toISOString(),
                isPremium: false,
                apiUsageCount: 0,
                role: firebaseUser.email?.toLowerCase().includes('admin') ? 'admin' : 'user'
              });
            }
          } catch (err) {
            console.error("Error fetching patient profile: ", err);
          }
        } else {
          setCurrentUser(null);
        }
        setAuthLoading(false);
      });

      return unsubscribe;
    };

    let unsubscribeFirebase: (() => void) | undefined;
    initAuth().then(unsub => {
      if (unsub) unsubscribeFirebase = unsub;
    });

    return () => {
      active = false;
      if (unsubscribeFirebase) unsubscribeFirebase();
    };
  }, []);

  const handleAuthChange = (newProfile: UserProfile | null) => {
    setCurrentUser(newProfile);
  };

  const navigateToTab = (tab: ActiveTab) => {
    setActiveTab(tab);
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#05070A] flex items-center justify-center font-sans text-[#E2E8F0]">
        <div className="text-center space-y-4">
          <div className="w-10 h-10 border-4 border-[#10B981] border-t-transparent rounded-full animate-spin mx-auto shadow-[0_0_15px_rgba(16,185,129,0.3)]"></div>
          <p className="text-xs text-slate-400 font-bold tracking-wide">Synchronizing medical credentials with secure directory...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen bg-[#05070A] text-[#E2E8F0] font-sans" id="app-root">
      
      {/* GLOBAL HEAD NAVIGATION BAR */}
      <nav className="sticky top-0 bg-[#0A0D14]/85 backdrop-blur-md border-b border-[#1E293B] z-50 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="relative flex items-center justify-between h-16">
            
            {/* Quick Tab Select triggers */}
            <div className="hidden md:flex items-center gap-6">
              <button 
                onClick={() => navigateToTab('landing')}
                className={`text-xs font-semibold px-2.5 py-1.5 rounded transition-colors ${
                  activeTab === 'landing' ? 'text-[#10B981] bg-emerald-500/10' : 'text-slate-400 hover:text-[#10B981]'
                }`}
              >
                Home Landing
              </button>
              <button 
                onClick={() => navigateToTab('chat')}
                className={`text-xs font-semibold px-2.5 py-1.5 rounded transition-colors ${
                  activeTab === 'chat' ? 'text-[#10B981] bg-emerald-500/10' : 'text-slate-400 hover:text-[#10B981]'
                }`}
              >
                Chat Assistant
              </button>
              
              <button 
                onClick={() => {
                  navigateToTab('landing');
                  setTimeout(() => {
                    const el = document.getElementById('pricing-section');
                    if (el) el.scrollIntoView({ behavior: 'smooth' });
                  }, 100);
                }}
                className="text-xs font-semibold text-slate-400 hover:text-[#10B981]"
              >
                Pricing Plans
              </button>
              <button 
                onClick={() => {
                  navigateToTab('landing');
                  setTimeout(() => {
                    const el = document.getElementById('faq-section');
                    if (el) el.scrollIntoView({ behavior: 'smooth' });
                  }, 100);
                }}
                className="text-xs font-semibold text-slate-400 hover:text-[#10B981]"
              >
                FAQs
              </button>
              <button 
                onClick={() => {
                  navigateToTab('landing');
                  setTimeout(() => {
                    const el = document.getElementById('contact-section');
                    if (el) el.scrollIntoView({ behavior: 'smooth' });
                  }, 100);
                }}
                className="text-xs font-semibold text-slate-400 hover:text-[#10B981]"
              >
                Contact & Feedback
              </button>

              {/* Admin Dashboard Badge Trigger */}
              {currentUser?.role === 'admin' && (
                <button 
                  onClick={() => navigateToTab('admin')}
                  className={`text-xs font-extrabold px-3 py-1.5 rounded-full flex items-center gap-1.5 border transition-colors ${
                    activeTab === 'admin' 
                      ? 'bg-emerald-500/15 border-emerald-500/30 text-[#10B981]' 
                      : 'border-[#1E293B] text-slate-400 hover:bg-[#0D1219]'
                  }`}
                >
                  <Settings className="w-3.5 h-3.5 animate-spin-slow" />
                  <span>Admin Panel</span>
                </button>
              )}
            </div>

            {/* Logo / Brand Title - Centered Horizontally at the Page Top */}
            <div 
              onClick={() => navigateToTab('landing')}
              className="flex items-center gap-2.5 cursor-pointer shrink-0 md:absolute md:left-1/2 md:-translate-x-1/2 z-10"
              id="brand-logo"
            >
              <div className="w-9 h-9 rounded-lg bg-[#10B981] flex items-center justify-center text-white shadow-[0_0_15px_rgba(16,185,129,0.3)]">
                <Heart className="w-5 h-5 fill-white text-[#10B981] shrink-0" />
              </div>
              <div>
                <span className="text-base font-black text-white tracking-tight leading-none block font-sans">
                  Healthcare Bot
                </span>
                <span className="text-[10px] text-[#10B981] font-extrabold tracking-widest uppercase mt-0.5 block font-sans">
                  AI Portal
                </span>
              </div>
            </div>

            {/* Profile Navigation Badge */}
            <div className="flex items-center gap-3">
              {currentUser ? (
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => navigateToTab('profile')}
                    className="flex items-center gap-2 p-1.5 bg-[#0D1219] hover:bg-[#1E293B] rounded-full border border-[#1E293B] transition-colors"
                  >
                    <div className="w-7 h-7 bg-[#10B981] text-white rounded-full font-bold text-xs flex items-center justify-center relative">
                      {currentUser.displayName ? currentUser.displayName.slice(0, 2).toUpperCase() : 'US'}
                      {currentUser.isPremium && (
                        <div className="absolute -top-1 -right-1 bg-yellow-500 rounded-full p-0.5 text-slate-900 border border-[#0A0D14]">
                          <Crown className="w-2.5 h-2.5 fill-slate-900" />
                        </div>
                      )}
                    </div>
                    <span className="text-xs font-bold text-slate-200 hidden sm:inline px-1">
                      {currentUser.displayName || 'Associate'}
                    </span>
                  </button>
                </div>
              ) : (
                <button 
                  onClick={() => navigateToTab('profile')}
                  className="px-4 py-2 bg-[#10B981] hover:bg-emerald-600 text-white font-bold text-xs rounded-lg shadow-md hover:shadow-emerald-500/10 transition-colors"
                  id="nav-signin-btn"
                >
                  Sign In
                </button>
              )}
            </div>

          </div>
        </div>
      </nav>

      {/* RENDER ACTIVE TAB VIEW */}
      <main className="flex-1">
        {activeTab === 'landing' && (
          <LandingPage onNavigate={navigateToTab} currentUser={currentUser} />
        )}
        {activeTab === 'chat' && (
          <ChatInterface currentUser={currentUser} onNavigate={navigateToTab} />
        )}
        {activeTab === 'profile' && (
          <UserProfileComponent 
            currentUser={currentUser} 
            onAuthChange={handleAuthChange} 
            onNavigate={navigateToTab} 
          />
        )}
        {activeTab === 'admin' && currentUser?.role === 'admin' && (
          <AdminDashboard />
        )}
      </main>

      {/* FOOTER BAR */}
      {activeTab === 'landing' && (
        <footer className="bg-slate-900 border-t border-slate-800 text-slate-400 py-12" id="global-footer">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div>
                <div className="flex items-center gap-2 text-white font-bold mb-4">
                  <Stethoscope className="w-5 h-5 text-teal-500" />
                  <span>Healthcare Information Bot</span>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed max-w-sm">
                  Empowering researchers, educators, and patients with secure clinical-grade AI summaries, pharmaceutical medical dictionary explanations, and translations.
                </p>
              </div>

              <div>
                <h4 className="text-white text-xs font-bold uppercase tracking-wider mb-4">Quick Links</h4>
                <ul className="text-xs space-y-2.5">
                  <li>
                    <button onClick={() => navigateToTab('landing')} className="hover:text-white transition-colors">
                      Home Landing
                    </button>
                  </li>
                  <li>
                    <button onClick={() => navigateToTab('chat')} className="hover:text-white transition-colors">
                      AI Chat Portal
                    </button>
                  </li>
                  <li>
                    <button onClick={() => navigateToTab('profile')} className="hover:text-white transition-colors">
                      Account Dashboard
                    </button>
                  </li>
                </ul>
              </div>

              <div>
                <h4 className="text-white text-xs font-bold uppercase tracking-wider mb-4">Clinical Quality</h4>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Our databases are checked weekly against WHO and CDC public health guidelines to ensure absolute trustworthiness of medical terms and explanations.
                </p>
              </div>
            </div>

            <div className="border-t border-slate-800 pt-8 flex flex-col md:flex-row justify-between items-center gap-4 text-xs text-slate-500">
              <p>© 2026 Healthcare Information AI. All rights reserved.</p>
              <div className="flex gap-4">
                <span className="hover:text-white transition-colors cursor-pointer">Privacy Policy</span>
                <span>•</span>
                <span className="hover:text-white transition-colors cursor-pointer">Terms of Use</span>
              </div>
            </div>
          </div>
        </footer>
      )}
    </div>
  );
}
