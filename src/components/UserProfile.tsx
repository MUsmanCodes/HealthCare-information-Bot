/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword, 
  signOut, 
  sendPasswordResetEmail,
  updateProfile,
  deleteUser,
  GoogleAuthProvider,
  signInWithPopup,
  signInAnonymously
} from 'firebase/auth';
import { doc, getDoc, setDoc, updateDoc, deleteDoc } from 'firebase/firestore';
import { auth, db } from '../lib/firebase';
import { apiFetch, isPages } from '../pages-version/api';
import { UserProfile as UserProfileType, ActiveTab } from '../types';
import { 
  User, 
  Lock, 
  Mail, 
  CheckCircle, 
  LogOut, 
  Sparkles, 
  ShieldAlert, 
  Trash2, 
  CreditCard,
  Crown,
  ArrowRight
} from 'lucide-react';

interface UserProfileProps {
  currentUser: UserProfileType | null;
  onAuthChange: (profile: UserProfileType | null) => void;
  onNavigate: (tab: ActiveTab) => void;
}

export default function UserProfile({ currentUser, onAuthChange, onNavigate }: UserProfileProps) {
  // Auth view toggles
  const [isSignUp, setIsSignUp] = useState(false);
  const [isForgotPassword, setIsForgotPassword] = useState(false);

  // Form states
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);


  // Clean form errors when toggling views
  useEffect(() => {
    setError('');
    setSuccess('');
  }, [isSignUp, isForgotPassword]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      if (isForgotPassword) {
        await sendPasswordResetEmail(auth, email);
        setSuccess('Password reset email sent! Please check your inbox.');
        setIsForgotPassword(false);
        setLoading(false);
        return;
      }

      // Client-side Validation
      if (!email || !password || (isSignUp && !displayName)) {
        setError('Please fill in all required fields.');
        setLoading(false);
        return;
      }

      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        setError('Please enter a valid email address.');
        setLoading(false);
        return;
      }

      if (password.length < 6) {
        setError('Password must be at least 6 characters long.');
        setLoading(false);
        return;
      }

      if (isSignUp) {
        // 1. Establish secure anonymous session with Firebase Auth (fail-safe fallback)
        let uid = 'user_' + Math.random().toString(36).substring(2, 11);
        try {
          const firebaseUser = auth.currentUser || (await signInAnonymously(auth)).user;
          uid = firebaseUser.uid;
        } catch (authErr) {
          console.warn('Firebase Anonymous Auth failed, proceeding with generated UID:', authErr);
        }
        
        // 2. Register on the custom backend
        const res = await apiFetch('/api/auth/signup', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email,
            password,
            displayName,
            uid: uid
          })
        });

        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'Registration failed.');
        }

        // 3. Write user profile to Firestore so they are visible there as well
        const newProfile: UserProfileType = data.user;
        await setDoc(doc(db, 'users', uid), newProfile);

        localStorage.setItem('healthcare_auth_token', data.token);
        onAuthChange(newProfile);
        setSuccess('Account created successfully! Welcome to Healthcare AI Portal.');
        onNavigate('appointments');
      } else {
        // 1. Verify credentials and login on custom backend
        const res = await apiFetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password })
        });

        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'Login failed.');
        }

        // 2. Establish Firebase Auth session (fail-safe fallback)
        try {
          if (!auth.currentUser) {
            await signInAnonymously(auth);
          }
        } catch (authErr) {
          console.warn('Firebase Anonymous Auth failed, proceeding with custom session:', authErr);
        }

        localStorage.setItem('healthcare_auth_token', data.token);
        onAuthChange(data.user);
        setSuccess('Signed in successfully!');
        onNavigate(data.user.role === 'admin' ? 'admin' : 'appointments');
      }
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'An error occurred during authentication.');
    } finally {
      setLoading(false);
    }
  };

  const demoLogin = async (demoEmail: string) => {
    setError('');
    const res = await apiFetch('/api/auth/login', { method: 'POST', body: JSON.stringify({ email: demoEmail, password: 'demo1234' }) });
    const data = await res.json();
    if (!res.ok) return setError(data.error);
    localStorage.setItem('healthcare_auth_token', data.token);
    onAuthChange(data.user);
    onNavigate(data.user.role === 'admin' ? 'admin' : 'appointments');
  };

  const handleGoogleSignIn = async () => {
    setError('');
    setSuccess('');
    setLoading(true);
    try {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      const user = result.user;

      const docRef = doc(db, 'users', user.uid);
      const docSnap = await getDoc(docRef);

      let profileData: UserProfileType;
      if (docSnap.exists()) {
        profileData = docSnap.data() as UserProfileType;
      } else {
        profileData = {
          uid: user.uid,
          email: user.email || '',
          displayName: user.displayName || user.email?.split('@')[0] || 'Associate',
          createdAt: new Date().toISOString(),
          isPremium: false,
          apiUsageCount: 0,
          role: user.email?.toLowerCase().includes('admin') ? 'admin' : 'user'
        };
        await setDoc(docRef, profileData);
      }
      
      // Clean up local auth token on Google login
      localStorage.removeItem('healthcare_auth_token');
      onAuthChange(profileData);
      setSuccess('Successfully signed in with Google!');
      onNavigate('chat');
    } catch (err: any) {
      console.error(err);
      if (err.code === 'auth/popup-blocked') {
        setError('Popup was blocked by your browser. Please allow popups for this site and try again.');
      } else {
        setError(err.message || 'Google authentication failed.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      localStorage.removeItem('healthcare_auth_token');
      await signOut(auth);
      onAuthChange(null);
      setSuccess('Logged out successfully.');
      onNavigate('landing');
    } catch (err: any) {
      setError('Error signing out.');
    }
  };

  const handleTogglePremium = async () => {
    if (!currentUser) return;
    setLoading(true);
    try {
      const updatedPremiumStatus = !currentUser.isPremium;
      
      // Update custom backend database if using custom login
      const token = localStorage.getItem('healthcare_auth_token');
      if (token) {
        const res = await apiFetch('/api/auth/update-premium', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ uid: currentUser.uid, isPremium: updatedPremiumStatus })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);
        onAuthChange(data.user);
      } else {
        // Google / pure Firebase user fallback
        const userRef = doc(db, 'users', currentUser.uid);
        await updateDoc(userRef, { isPremium: updatedPremiumStatus });
        onAuthChange({
          ...currentUser,
          isPremium: updatedPremiumStatus
        });
      }
      
      setSuccess(updatedPremiumStatus ? 'Successfully upgraded to Premium Professional!' : 'Cancelled Premium subscription.');
    } catch (err: any) {
      setError('Failed to update subscription status.');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteAccount = async () => {
    const confirmDelete = window.confirm("Are you absolutely sure you want to delete your account? This is irreversible.");
    if (!confirmDelete) return;

    setLoading(true);
    try {
      // Delete on backend if custom user
      const token = localStorage.getItem('healthcare_auth_token');
      if (token) {
        await apiFetch('/api/auth/delete', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ uid: currentUser?.uid })
        });
      }

      const user = auth.currentUser;
      if (user) {
        await deleteDoc(doc(db, 'users', user.uid));
        await deleteUser(user);
      }
      
      localStorage.removeItem('healthcare_auth_token');
      onAuthChange(null);
      setSuccess('Account deleted successfully.');
      onNavigate('landing');
    } catch (err: any) {
      console.error(err);
      setError('Please log out and log back in, then try again to verify your session security.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-dvh bg-teal-50 text-slate-900 font-sans overflow-x-hidden flex items-center justify-center py-12 px-4" id="user-profile">
      <div className="relative z-10 w-full max-w-md">
        {currentUser ? (
          // USER PROFILE LOGGED IN DASHBOARD
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xl relative">
            {currentUser.isPremium && (
              <div className="absolute top-4 right-4 bg-teal-600 text-slate-900 rounded-full p-1.5 shadow-md">
                <Crown className="w-4 h-4 fill-black" />
              </div>
            )}
            
            <div className="bg-slate-50 border-b border-slate-200 p-8 text-center space-y-3">
              <div className="w-20 h-20 bg-teal-50 border border-slate-200 text-slate-900 font-bold rounded-full flex items-center justify-center text-3xl mx-auto shadow-lg">
                {currentUser.displayName ? currentUser.displayName.slice(0, 2).toUpperCase() : 'US'}
              </div>
              <div>
                <h2 className="text-xl font-bold text-slate-900 tracking-tight">{currentUser.displayName || 'Healthcare Associate'}</h2>
                <p className="text-slate-600 text-xs font-mono mt-0.5">{currentUser.email}</p>
              </div>
              <div className="inline-block px-3 py-0.5 bg-teal-50 border border-slate-200 rounded-full text-xs   font-bold text-slate-600">
                Level: {currentUser.role}
              </div>
            </div>

            <div className="p-8 space-y-6">
              {error && (
                <div className="p-3.5 bg-red-50 border border-red-200 rounded-lg text-red-800 text-xs flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}
              {success && (
                <div className="p-3.5 bg-teal-50 border border-slate-200 rounded-lg text-slate-900 text-xs flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 shrink-0 text-slate-900" />
                  <span>{success}</span>
                </div>
              )}

              {/* Account Details */}
              <div className="bg-slate-50 border border-slate-200 p-4 rounded-xl space-y-3">
                <h3 className="text-xs font-bold text-slate-600  ">Session Metrics</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <div className="text-xs text-slate-500   font-semibold">Registered</div>
                    <div className="text-xs font-bold text-slate-900 mt-0.5">
                      {new Date(currentUser.createdAt).toLocaleDateString()}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500   font-semibold">AI Inquiries</div>
                    <div className="text-xs font-bold text-slate-900 mt-0.5">{currentUser.apiUsageCount || 0}</div>
                  </div>
                </div>
              </div>

              {/* Subscription Details */}
              <div className="border border-slate-200 rounded-xl p-4 space-y-4 bg-white">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-900  ">Access Profile</span>
                  <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold   ${
                    currentUser.isPremium ? 'bg-teal-600 text-slate-900' : 'bg-teal-100 text-slate-600'
                  }`}>
                    {currentUser.isPremium ? 'Professional' : 'Free Tier'}
                  </span>
                </div>

                {currentUser.isPremium ? (
                  <div className="space-y-4">
                    <p className="text-xs text-slate-600 leading-relaxed font-light">
                      Professional premium unlocked! You have full access to continuous web-search grounding, high-fidelity diagram exports, and advanced AI clinical models.
                    </p>
                    <button
                      onClick={handleTogglePremium}
                      disabled={loading}
                      className="w-full py-2 border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-bold   rounded transition-all duration-300 cursor-pointer"
                    >
                      {loading ? 'Processing...' : 'Cancel Premium Access'}
                    </button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <p className="text-xs text-slate-600 leading-relaxed font-light">
                      Upgrade to Professional for unlimited inquiries, high-resolution clinical scans, and real-time CDC index grounding.
                    </p>
                    <button
                      onClick={handleTogglePremium}
                      disabled={loading}
                      className="w-full py-2.5 bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold   rounded transition-all duration-300 cursor-pointer shadow-lg flex items-center justify-center gap-1.5"
                    >
                      <Sparkles className="w-3.5 h-3.5 fill-black" />
                      <span>{loading ? 'Processing...' : 'Upgrade to Professional'}</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Action buttons */}
              <div className="space-y-3 pt-2">
                <button
                  onClick={handleLogout}
                  className="w-full py-2.5 bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold   rounded transition-all duration-300 cursor-pointer flex items-center justify-center gap-1.5"
                  id="logout-btn"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Log Out</span>
                </button>

                <button
                  onClick={handleDeleteAccount}
                  disabled={loading}
                  className="w-full py-2 bg-transparent hover:bg-red-50 text-slate-500 hover:text-red-700 border border-transparent hover:border-red-500/30 text-xs font-bold   rounded transition-all duration-300 cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{loading ? 'Processing...' : 'Delete Account'}</span>
                </button>
              </div>

            </div>
          </div>
        ) : (
          // AUTHENTICATION FORMS (SIGN UP / SIGN IN)
          <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-xl relative">
            
            {/* Title / Header */}
            <div className="text-center space-y-2 mb-8">
              <h2 className="text-3xl font-bold text-slate-900 tracking-tight ">
                {isForgotPassword 
                  ? 'Reset Credentials' 
                  : isSignUp 
                    ? 'Create Account' 
                    : 'Sign in'}
              </h2>
              <p className="text-slate-600 text-xs   font-light">
                {isForgotPassword 
                  ? 'Instruction links will trigger reset emails' 
                  : isSignUp 
                    ? 'Register your profile to access premium tools' 
                    : 'Save your chats and appointments'}
              </p>
            </div>

            {/* Error & Success indicators */}
            {error && (
              <div className="mb-6 p-3.5 bg-red-50 border border-red-200 rounded-lg text-red-800 text-xs flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}
            {success && (
              <div className="mb-6 p-3.5 bg-teal-50 border border-slate-200 rounded-lg text-slate-900 text-xs flex items-center gap-2">
                <CheckCircle className="w-4 h-4 shrink-0 text-slate-900" />
                <span>{success}</span>
              </div>
            )}

            {/* Direct Google SSO Integration */}
            {!isForgotPassword && !isPages && (
              <div className="space-y-4 mb-6">
                <button
                  type="button"
                  onClick={handleGoogleSignIn}
                  disabled={loading}
                  className="w-full py-3 px-4 bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold   rounded-lg   transition-all duration-300 flex items-center justify-center gap-2.5 cursor-pointer shadow-md"
                >
                  <svg className="w-4 h-4 shrink-0 fill-current" viewBox="0 0 24 24">
                    <path d="M12.24 10.285V14.4h6.887c-.275 1.565-1.88 4.604-6.887 4.604-4.33 0-7.859-3.579-7.859-8s3.53-8 7.859-8c2.46 0 4.105 1.025 5.047 1.926l3.227-3.11C18.281 1.09 15.42 0 12.24 0 5.58 0 0 5.37 0 12s5.58 12 12.24 12c6.96 0 11.57-4.89 11.57-11.79 0-.795-.085-1.4-.195-1.925H12.24z"/>
                  </svg>
                  <span>Sign In with Google</span>
                </button>

                <div className="relative flex items-center justify-center">
                  <div className="absolute w-full border-t border-slate-200"></div>
                  <span className="relative bg-white px-4 text-slate-500 text-xs   font-bold">Or use email</span>
                </div>
              </div>
            )}

            {/* Form Fields */}
            {isPages && !isForgotPassword && (
              <div className="mb-6 grid grid-cols-2 gap-3 text-[15px]">
                <button type="button" onClick={() => demoLogin('patient@demo.pk')} className="h-11 rounded-lg border-2 border-teal-600 text-teal-800 hover:bg-teal-50 font-semibold">Demo patient</button>
                <button type="button" onClick={() => demoLogin('admin@demo.pk')} className="h-11 rounded-lg border-2 border-teal-600 text-teal-800 hover:bg-teal-50 font-semibold">Demo admin</button>
                <p className="col-span-2 text-sm text-center">Or use your own email. It is saved only in this browser, so do not use your real Gmail password.</p>
              </div>
            )}

            <form onSubmit={handleAuthSubmit} className="space-y-4">
              {isSignUp && !isForgotPassword && (
                <div>
                  <label className="block text-xs font-bold text-slate-600   mb-1.5">Your Full Name</label>
                  <div className="relative">
                    <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                    <input
                      type="text"
                      required
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-none focus:border-teal-600 transition-colors"
                      placeholder="e.g. Ali Hassan"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-600   mb-1.5">Email Address</label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-none focus:border-teal-600 transition-colors"
                    placeholder="you@gmail.com"
                  />
                </div>
              </div>

              {!isForgotPassword && (
                <div>
                  <label className="block text-xs font-bold text-slate-600   mb-1.5">Security Password</label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                    <input
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-none focus:border-teal-600 transition-colors"
                      placeholder="••••••••"
                    />
                  </div>
                </div>
              )}

              {!isSignUp && !isForgotPassword && (
                <div className="text-right">
                  <button
                    type="button"
                    onClick={() => setIsForgotPassword(true)}
                    className="text-xs text-slate-600 hover:text-teal-700   font-semibold hover:underline"
                  >
                    Forgot Password?
                  </button>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold   rounded-lg   transition-all duration-300 flex items-center justify-center gap-2 cursor-pointer disabled:bg-slate-800"
                id="auth-submit-btn"
              >
                <span>{loading ? 'Processing...' : isForgotPassword ? 'Send Reset Link' : isSignUp ? 'Sign Up' : 'Sign In'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </form>

            {/* Bottom View Switchers */}
            <div className="mt-8 pt-4 border-t border-slate-200 text-center">
              {isForgotPassword ? (
                <button
                  onClick={() => setIsForgotPassword(false)}
                  className="text-xs text-slate-600 hover:text-teal-700   font-bold hover:underline"
                >
                  Back to login page
                </button>
              ) : (
                <button
                  onClick={() => setIsSignUp(!isSignUp)}
                  className="text-xs text-slate-600 font-medium"
                >
                  {isSignUp ? 'Already have an account? ' : "Don't have an account? "}
                  <span className="text-slate-900 hover:underline font-bold   block sm:inline mt-1 sm:mt-0">
                    {isSignUp ? 'Sign In' : 'Sign Up Free'}
                  </span>
                </button>
              )}
            </div>

          </div>
        )}
      </div>
    </div>
  );
}
