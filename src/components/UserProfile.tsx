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

  // Canvas starfield particle system
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let particles: Array<{
      x: number;
      y: number;
      size: number;
      vx: number;
      vy: number;
      opacity: number;
      twinkleSpeed: number;
      twinkleDir: number;
    }> = [];

    let mouseX = window.innerWidth / 2;
    let mouseY = window.innerHeight / 2;
    let currentOffsetX = 0;
    let currentOffsetY = 0;

    const initParticles = (width: number, height: number) => {
      const count = Math.min(150, Math.floor((width * height) / 8000));
      particles = [];
      for (let i = 0; i < count; i++) {
        particles.push({
          x: Math.random() * width,
          y: Math.random() * height,
          size: Math.random() * 1.5 + 0.5,
          vx: (Math.random() - 0.5) * 0.1,
          vy: (Math.random() - 0.5) * 0.1,
          opacity: Math.random() * 0.8 + 0.2,
          twinkleSpeed: 0.003 + Math.random() * 0.007,
          twinkleDir: Math.random() > 0.5 ? 1 : -1,
        });
      }
    };

    const handleResize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      initParticles(canvas.width, canvas.height);
    };

    const handleMouseMove = (e: MouseEvent) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
    };

    window.addEventListener('resize', handleResize);
    window.addEventListener('mousemove', handleMouseMove);
    handleResize();

    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const targetOffsetX = (mouseX - canvas.width / 2) * -0.04;
      const targetOffsetY = (mouseY - canvas.height / 2) * -0.04;
      currentOffsetX += (targetOffsetX - currentOffsetX) * 0.06;
      currentOffsetY += (targetOffsetY - currentOffsetY) * 0.06;

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];

        p.x += p.vx;
        p.y += p.vy;

        if (p.x < 0) p.x = canvas.width;
        if (p.x > canvas.width) p.x = 0;
        if (p.y < 0) p.y = canvas.height;
        if (p.y > canvas.height) p.y = 0;

        p.opacity += p.twinkleSpeed * p.twinkleDir;
        if (p.opacity > 1) {
          p.opacity = 1;
          p.twinkleDir = -1;
        } else if (p.opacity < 0.1) {
          p.opacity = 0.1;
          p.twinkleDir = 1;
        }

        const renderX = (p.x + currentOffsetX * p.size) % canvas.width;
        const renderY = (p.y + currentOffsetY * p.size) % canvas.height;

        ctx.fillStyle = `rgba(255, 255, 255, ${p.opacity})`;
        ctx.beginPath();
        ctx.arc(
          renderX < 0 ? renderX + canvas.width : renderX, 
          renderY < 0 ? renderY + canvas.height : renderY, 
          p.size, 
          0, 
          Math.PI * 2
        );
        ctx.fill();
      }

      animationFrameId = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('mousemove', handleMouseMove);
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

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
        onNavigate('chat');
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
        onNavigate('chat');
      }
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'An error occurred during authentication.');
    } finally {
      setLoading(false);
    }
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
    <div className="relative min-h-[calc(100vh-4rem)] bg-black text-white font-sans overflow-x-hidden flex items-center justify-center py-12 px-4" id="user-profile">
      {/* Dynamic Starfield Background */}
      <canvas ref={canvasRef} className="fixed inset-0 w-full h-full pointer-events-none z-0" />

      {/* Gentle visual overlay spotlight */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-slate-900/10 rounded-full blur-[140px] pointer-events-none z-0"></div>

      <div className="relative z-10 w-full max-w-md">
        {currentUser ? (
          // USER PROFILE LOGGED IN DASHBOARD
          <div className="bg-[#0A0D14] rounded-2xl border border-white/10 overflow-hidden shadow-2xl relative">
            {currentUser.isPremium && (
              <div className="absolute top-4 right-4 bg-white text-black rounded-full p-1.5 shadow-md">
                <Crown className="w-4 h-4 fill-black" />
              </div>
            )}
            
            <div className="bg-white/[0.02] border-b border-white/5 p-8 text-center space-y-3">
              <div className="w-20 h-20 bg-white/5 border border-white/20 text-white font-black rounded-full flex items-center justify-center text-3xl mx-auto shadow-lg">
                {currentUser.displayName ? currentUser.displayName.slice(0, 2).toUpperCase() : 'US'}
              </div>
              <div>
                <h2 className="text-xl font-bold text-white tracking-tight">{currentUser.displayName || 'Healthcare Associate'}</h2>
                <p className="text-slate-400 text-xs font-mono mt-0.5">{currentUser.email}</p>
              </div>
              <div className="inline-block px-3 py-0.5 bg-white/5 border border-white/10 rounded-full text-[10px] uppercase tracking-widest font-bold text-slate-300">
                Level: {currentUser.role}
              </div>
            </div>

            <div className="p-8 space-y-6">
              {error && (
                <div className="p-3.5 bg-red-950/20 border border-red-500/30 rounded-lg text-red-300 text-xs flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}
              {success && (
                <div className="p-3.5 bg-white/5 border border-white/20 rounded-lg text-white text-xs flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 shrink-0 text-white" />
                  <span>{success}</span>
                </div>
              )}

              {/* Account Details */}
              <div className="bg-white/[0.02] border border-white/10 p-4 rounded-xl space-y-3">
                <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Session Metrics</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <div className="text-[9px] text-slate-500 uppercase tracking-wider font-semibold">Registered</div>
                    <div className="text-xs font-bold text-white mt-0.5">
                      {new Date(currentUser.createdAt).toLocaleDateString()}
                    </div>
                  </div>
                  <div>
                    <div className="text-[9px] text-slate-500 uppercase tracking-wider font-semibold">AI Inquiries</div>
                    <div className="text-xs font-bold text-white mt-0.5">{currentUser.apiUsageCount || 0}</div>
                  </div>
                </div>
              </div>

              {/* Subscription Details */}
              <div className="border border-white/10 rounded-xl p-4 space-y-4 bg-white/[0.01]">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white uppercase tracking-wider">Access Profile</span>
                  <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-extrabold uppercase tracking-widest ${
                    currentUser.isPremium ? 'bg-white text-black' : 'bg-white/10 text-slate-300'
                  }`}>
                    {currentUser.isPremium ? 'Professional' : 'Free Tier'}
                  </span>
                </div>

                {currentUser.isPremium ? (
                  <div className="space-y-4">
                    <p className="text-xs text-slate-400 leading-relaxed font-light">
                      Professional premium unlocked! You have full access to continuous web-search grounding, high-fidelity diagram exports, and advanced AI clinical models.
                    </p>
                    <button
                      onClick={handleTogglePremium}
                      disabled={loading}
                      className="w-full py-2 bg-transparent hover:bg-white hover:text-black border border-white text-white text-xs font-bold uppercase tracking-widest rounded transition-all duration-300 cursor-pointer"
                    >
                      {loading ? 'Processing...' : 'Cancel Premium Access'}
                    </button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <p className="text-xs text-slate-400 leading-relaxed font-light">
                      Upgrade to Professional for unlimited inquiries, high-resolution clinical scans, and real-time CDC index grounding.
                    </p>
                    <button
                      onClick={handleTogglePremium}
                      disabled={loading}
                      className="w-full py-2.5 bg-white text-black hover:bg-slate-200 text-xs font-bold uppercase tracking-widest rounded transition-all duration-300 cursor-pointer shadow-lg flex items-center justify-center gap-1.5"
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
                  className="w-full py-2.5 bg-white text-black hover:bg-slate-200 text-xs font-bold uppercase tracking-widest rounded transition-all duration-300 cursor-pointer flex items-center justify-center gap-1.5"
                  id="logout-btn"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Log Out</span>
                </button>

                <button
                  onClick={handleDeleteAccount}
                  disabled={loading}
                  className="w-full py-2 bg-transparent hover:bg-red-950/20 text-slate-500 hover:text-red-400 border border-transparent hover:border-red-500/30 text-xs font-bold uppercase tracking-widest rounded transition-all duration-300 cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{loading ? 'Processing...' : 'Delete Account'}</span>
                </button>
              </div>

            </div>
          </div>
        ) : (
          // AUTHENTICATION FORMS (SIGN UP / SIGN IN)
          <div className="bg-[#0A0D14] p-8 rounded-2xl border border-white/10 shadow-2xl relative">
            
            {/* Title / Header */}
            <div className="text-center space-y-2 mb-8">
              <h2 className="text-3xl font-extrabold text-white tracking-tight uppercase">
                {isForgotPassword 
                  ? 'Reset Credentials' 
                  : isSignUp 
                    ? 'Create Account' 
                    : 'System Sign In'}
              </h2>
              <p className="text-slate-400 text-xs tracking-wider uppercase font-light">
                {isForgotPassword 
                  ? 'Instruction links will trigger reset emails' 
                  : isSignUp 
                    ? 'Register your profile to access premium tools' 
                    : 'Access secure clinical charts & transcripts'}
              </p>
            </div>

            {/* Error & Success indicators */}
            {error && (
              <div className="mb-6 p-3.5 bg-red-950/20 border border-red-500/30 rounded-lg text-red-300 text-xs flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}
            {success && (
              <div className="mb-6 p-3.5 bg-white/5 border border-white/20 rounded-lg text-white text-xs flex items-center gap-2">
                <CheckCircle className="w-4 h-4 shrink-0 text-white" />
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
                  className="w-full py-3 px-4 border border-white bg-transparent text-white text-xs font-bold tracking-widest uppercase rounded-lg hover:bg-white hover:text-black transition-all duration-300 flex items-center justify-center gap-2.5 cursor-pointer shadow-md"
                >
                  <svg className="w-4 h-4 shrink-0 fill-current" viewBox="0 0 24 24">
                    <path d="M12.24 10.285V14.4h6.887c-.275 1.565-1.88 4.604-6.887 4.604-4.33 0-7.859-3.579-7.859-8s3.53-8 7.859-8c2.46 0 4.105 1.025 5.047 1.926l3.227-3.11C18.281 1.09 15.42 0 12.24 0 5.58 0 0 5.37 0 12s5.58 12 12.24 12c6.96 0 11.57-4.89 11.57-11.79 0-.795-.085-1.4-.195-1.925H12.24z"/>
                  </svg>
                  <span>Sign In with Google</span>
                </button>

                <div className="relative flex items-center justify-center">
                  <div className="absolute w-full border-t border-white/10"></div>
                  <span className="relative bg-[#0A0D14] px-4 text-slate-500 text-[10px] uppercase tracking-widest font-bold">Or use email</span>
                </div>
              </div>
            )}

            {/* Form Fields */}
            <form onSubmit={handleAuthSubmit} className="space-y-4">
              {isSignUp && !isForgotPassword && (
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Your Full Name</label>
                  <div className="relative">
                    <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                    <input
                      type="text"
                      required
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      className="w-full pl-10 pr-4 py-2.5 bg-[#0D1219] border border-white/10 rounded-lg text-xs text-white focus:outline-none focus:border-white transition-colors"
                      placeholder="e.g., Dr. Jane Doe"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Email Address</label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 bg-[#0D1219] border border-white/10 rounded-lg text-xs text-white focus:outline-none focus:border-white transition-colors"
                    placeholder="you@hospital.com"
                  />
                </div>
              </div>

              {!isForgotPassword && (
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Security Password</label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                    <input
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full pl-10 pr-4 py-2.5 bg-[#0D1219] border border-white/10 rounded-lg text-xs text-white focus:outline-none focus:border-white transition-colors"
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
                    className="text-[10px] text-slate-400 hover:text-white uppercase tracking-wider font-semibold hover:underline"
                  >
                    Forgot Password?
                  </button>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 border border-white bg-transparent text-white text-xs font-bold tracking-widest uppercase rounded-lg hover:bg-white hover:text-black transition-all duration-300 flex items-center justify-center gap-2 cursor-pointer disabled:bg-slate-800"
                id="auth-submit-btn"
              >
                <span>{loading ? 'Processing...' : isForgotPassword ? 'Send Reset Link' : isSignUp ? 'Sign Up' : 'Sign In'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </form>

            {/* Bottom View Switchers */}
            <div className="mt-8 pt-4 border-t border-white/10 text-center">
              {isForgotPassword ? (
                <button
                  onClick={() => setIsForgotPassword(false)}
                  className="text-xs text-slate-400 hover:text-white uppercase tracking-widest font-bold hover:underline"
                >
                  Back to login page
                </button>
              ) : (
                <button
                  onClick={() => setIsSignUp(!isSignUp)}
                  className="text-xs text-slate-400 font-medium"
                >
                  {isSignUp ? 'Already have an account? ' : "Don't have an account? "}
                  <span className="text-white hover:underline font-bold uppercase tracking-wider block sm:inline mt-1 sm:mt-0">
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
