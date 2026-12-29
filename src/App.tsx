/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from './lib/firebase';
import { apiFetch, isPages } from './pages-version/api';
import { UserProfile, ActiveTab, allTabs } from './types';
import * as P from './components/Pages';
import LandingPage from './components/LandingPage';
import ChatInterface from './components/ChatInterface';
import UserProfileComponent from './components/UserProfile';
import AdminDashboard from './components/AdminDashboard';
import Sidebar from './components/Sidebar';
import Login from './components/Login';
import Account from './components/Account';
import Appointments from './components/Appointments';

const guest: UserProfile = { uid: 'anonymous', email: '', displayName: 'Guest', createdAt: new Date().toISOString(), isPremium: false, apiUsageCount: 0, role: 'user' };
const tabNow = (): ActiveTab => allTabs.find((t) => t === window.location.hash.slice(1)) || 'landing';

export default function App() {
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [activeTab, setActiveTab] = useState<ActiveTab>(tabNow);
  useEffect(() => {
    const show = () => { setActiveTab(tabNow()); window.scrollTo(0, 0); };
    window.addEventListener('hashchange', show);
    return () => window.removeEventListener('hashchange', show);
  }, []);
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
    window.location.hash = tab;
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center font-sans text-slate-600">
        <div className="text-center space-y-4">
          <div className="w-10 h-10 border-4 border-teal-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-slate-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (isPages && !currentUser) return <Login onAuthChange={handleAuthChange} />;

  return (
    <div className="flex flex-col min-h-screen bg-white text-slate-600 font-sans" id="app-root">
      
      <Sidebar user={currentUser} activeTab={activeTab}>
        {activeTab === 'landing' && <LandingPage />}
        {activeTab === 'chat' && <ChatInterface currentUser={currentUser || (isPages ? guest : null)} onNavigate={navigateToTab} />}
        {activeTab === 'book' && <P.Book user={currentUser} />}
        {activeTab === 'appointments' && <Appointments user={currentUser} />}
        {activeTab === 'services' && <P.Services />}
        {activeTab === 'doctors' && <P.Doctors />}
        {activeTab === 'pharmacy' && <P.Pharmacy user={currentUser} />}
        {activeTab === 'videos' && <P.Videos />}
        {activeTab === 'lab' && <P.Lab user={currentUser} />}
        {activeTab === 'branches' && <P.Branches />}
        {activeTab === 'reviews' && <P.Reviews user={currentUser} />}
        {activeTab === 'pricing' && <P.Plans user={currentUser} />}
        {activeTab === 'faq' && <P.Faq />}
        {activeTab === 'contact' && <P.Contact user={currentUser} />}
        {activeTab === 'admin' && currentUser?.role === 'admin' && <AdminDashboard />}
        {(activeTab === 'profile' || (activeTab === 'admin' && currentUser?.role !== 'admin')) && (isPages && currentUser ? <Account user={currentUser} onAuthChange={handleAuthChange} /> : <UserProfileComponent currentUser={currentUser} onAuthChange={handleAuthChange} onNavigate={navigateToTab} />)}
      </Sidebar>
    </div>
  );
}
