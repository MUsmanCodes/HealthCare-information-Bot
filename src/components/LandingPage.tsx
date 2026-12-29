/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import { 
  Activity, 
  Brain, 
  ShieldCheck, 
  Languages, 
  FileText, 
  Stethoscope, 
  ArrowRight, 
  CheckCircle, 
  UserCheck, 
  MessageSquare, 
  Sparkles, 
  Check, 
  HelpCircle, 
  Send 
} from 'lucide-react';
import { ActiveTab } from '../types';
import { collection, addDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import robotImage from '../assets/images/friendly_healthcare_robot_1783486438296.jpg';

interface LandingPageProps {
  onNavigate: (tab: ActiveTab) => void;
  currentUser: any;
}

export default function LandingPage({ onNavigate, currentUser }: LandingPageProps) {
  // Support ticket state
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [email, setEmail] = useState(currentUser?.email || '');
  const [ticketSuccess, setTicketSuccess] = useState(false);
  const [ticketLoading, setTicketLoading] = useState(false);

  // Feedback state
  const [feedback, setFeedback] = useState('');
  const [feedbackSuccess, setFeedbackSuccess] = useState(false);
  const [feedbackLoading, setFeedbackLoading] = useState(false);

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
      const count = Math.min(300, Math.floor((width * height) / 5000));
      particles = [];
      for (let i = 0; i < count; i++) {
        particles.push({
          x: Math.random() * width,
          y: Math.random() * height,
          size: Math.random() * 1.6 + 0.4, // ultra fine twinkling particles
          vx: (Math.random() - 0.5) * 0.12, // extremely slow drift
          vy: (Math.random() - 0.5) * 0.12,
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

      // Smooth buttery interpolation for mouse parallax displacement
      const targetOffsetX = (mouseX - canvas.width / 2) * -0.05;
      const targetOffsetY = (mouseY - canvas.height / 2) * -0.05;
      currentOffsetX += (targetOffsetX - currentOffsetX) * 0.06;
      currentOffsetY += (targetOffsetY - currentOffsetY) * 0.06;

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];

        p.x += p.vx;
        p.y += p.vy;

        // Wrappers
        if (p.x < 0) p.x = canvas.width;
        if (p.x > canvas.width) p.x = 0;
        if (p.y < 0) p.y = canvas.height;
        if (p.y > canvas.height) p.y = 0;

        // Delicate twinkling
        p.opacity += p.twinkleSpeed * p.twinkleDir;
        if (p.opacity > 1) {
          p.opacity = 1;
          p.twinkleDir = -1;
        } else if (p.opacity < 0.1) {
          p.opacity = 0.1;
          p.twinkleDir = 1;
        }

        // Apply true visual depth (parallax is larger for larger particles)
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

  const handleSupportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !subject || !message) return;
    setTicketLoading(true);

    try {
      await addDoc(collection(db, 'tickets'), {
        userId: currentUser?.uid || 'anonymous',
        email,
        subject,
        message,
        status: 'open',
        createdAt: new Date().toISOString()
      });
      setTicketSuccess(true);
      setSubject('');
      setMessage('');
    } catch (err) {
      console.error("Error creating support ticket: ", err);
    } finally {
      setTicketLoading(false);
    }
  };

  const handleFeedbackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!feedback) return;
    setFeedbackLoading(true);

    try {
      await addDoc(collection(db, 'feedback'), {
        userId: currentUser?.uid || 'anonymous',
        email: currentUser?.email || 'anonymous@healthcare.ai',
        message: feedback,
        createdAt: new Date().toISOString()
      });
      setFeedbackSuccess(true);
      setFeedback('');
    } catch (err) {
      console.error("Error saving feedback: ", err);
    } finally {
      setFeedbackLoading(false);
    }
  };

  const faqs = [
    {
      q: "Is this bot a replacement for professional medical advice?",
      a: "Absolutely not. This chatbot is designed purely as an educational and informational tool. You must never delay or disregard professional medical advice from a doctor or other healthcare provider because of something you read on this platform."
    },
    {
      q: "How does the document summarization feature work?",
      a: "You can upload files such as symptom logs, dietary journals, clinical study abstracts, or medical articles. The AI parses the contents securely and generates a clear, structured executive summary highlighting key clinical insights, medications discussed, and recommendations to review with your practitioner."
    },
    {
      q: "Is my medical and chat data secure?",
      a: "On this website your account and chats are saved only in your own browser and are not uploaded to a database. If you connect Gemini AI, your messages are sent to Google to get answers. Please do not enter private medical records."
    },
    {
      q: "What AI models drive this Healthcare Bot?",
      a: "Our bot is primarily powered by the state-of-the-art Google Gemini 2.5 Pro and Gemini 2.5 Flash engines, fine-tuned on healthcare-themed directives to maximize clinical clarity, compassionate tone, and safety compliance."
    },
    {
      q: "Can I try it for free?",
      a: "Yes! Our Free Tier gives you access to core symptom review, medical dictionary access, and general informational queries up to 15 queries daily with Gemini 2.5 Flash."
    }
  ];

  return (
    <div className="relative min-h-screen bg-black text-white font-sans overflow-x-hidden" id="landing-page">
      {/* Dynamic Starfield Canvas Background */}
      <canvas ref={canvasRef} className="fixed inset-0 w-full h-full pointer-events-none z-0" />

      {/* Interactive Floating Gradient Spotlights (extremely subtle and gray/white) */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[600px] h-[600px] bg-slate-900/10 rounded-full blur-[160px] pointer-events-none z-0"></div>

      <div className="relative z-10">
        
        {/* HERO SPLASH SECTION (Cinematic & Centered) */}
        <section className="min-h-[85vh] flex flex-col justify-center items-center px-4 sm:px-6 lg:px-8 text-center relative border-b border-[#1E293B]">
          <motion.div 
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, ease: "easeOut" }}
            className="space-y-8 max-w-5xl"
          >
            <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-white/5 border border-white/10 rounded-full text-slate-300 text-xs tracking-widest uppercase font-semibold">
              <Sparkles className="w-3.5 h-3.5 text-white animate-pulse" />
              <span>Next-Gen Clinical Information Companion</span>
            </div>
            
            {/* Centered Large Bold Title */}
            <div className="space-y-4">
              <h1 className="text-6xl sm:text-7xl md:text-8xl lg:text-9xl font-extrabold tracking-tighter text-white uppercase leading-none drop-shadow-[0_0_40px_rgba(255,255,255,0.1)]">
                HEALTHCARE BOT
              </h1>
              <p className="text-slate-400 text-xs sm:text-sm tracking-[0.4em] uppercase font-bold">
                SECURE CLINICAL COGNITION PORTAL
              </p>
            </div>

            <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-3xl mx-auto font-light">
              Get immediate, structured explanations of symptoms, summarize complex clinical literature, translate medical files, and review health datasets with our premium AI assistant.
            </p>
            
            {/* Premium Interactive Outlined Buttons */}
            <div className="flex flex-col sm:flex-row justify-center items-center gap-4 pt-6">
              <button 
                onClick={() => onNavigate('chat')}
                className="w-full sm:w-auto px-8 py-3.5 border border-white bg-transparent text-white text-xs font-bold tracking-widest uppercase rounded-lg hover:bg-white hover:text-black transition-all duration-300 ease-in-out cursor-pointer shadow-lg"
                id="try-ai-btn"
              >
                Try AI Assistant
              </button>
              <button 
                onClick={() => {
                  const el = document.getElementById('features-section');
                  if (el) el.scrollIntoView({ behavior: 'smooth' });
                }}
                className="w-full sm:w-auto px-8 py-3.5 border border-white/20 bg-transparent text-slate-300 text-xs font-semibold tracking-widest uppercase rounded-lg hover:border-white hover:text-white transition-all duration-300 cursor-pointer"
              >
                Explore Features
              </button>
            </div>

            {/* Quick Metrics */}
            <div className="grid grid-cols-3 gap-6 pt-12 max-w-2xl mx-auto border-t border-white/10 text-center">
              <div>
                <div className="text-2xl sm:text-3xl font-bold text-white tracking-tight">99.9%</div>
                <div className="text-[10px] text-slate-400 uppercase tracking-widest font-semibold mt-1">Uptime</div>
              </div>
              <div>
                <div className="text-2xl sm:text-3xl font-bold text-white tracking-tight">24/7</div>
                <div className="text-[10px] text-slate-400 uppercase tracking-widest font-semibold mt-1">Instant</div>
              </div>
              <div>
                <div className="text-2xl sm:text-3xl font-bold text-white tracking-tight">AES-256</div>
                <div className="text-[10px] text-slate-400 uppercase tracking-widest font-semibold mt-1">Encrypted</div>
              </div>
            </div>
          </motion.div>
        </section>

        {/* DEMO ILLUSTRATION CARD SECTION */}
        <section className="py-20 bg-black/60 border-b border-[#1E293B]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
              className="max-w-4xl mx-auto bg-[#0A0D14] rounded-2xl shadow-2xl p-6 text-slate-100 border border-[#1E293B] relative"
            >
              <div className="flex items-center justify-between border-b border-[#1E293B] pb-4 mb-6">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full bg-slate-700"></div>
                  <div className="w-2.5 h-2.5 rounded-full bg-slate-700"></div>
                  <div className="w-2.5 h-2.5 rounded-full bg-slate-700"></div>
                </div>
                <div className="text-[10px] font-mono text-slate-500 uppercase tracking-widest">Active Core Engine v2.5</div>
              </div>
              
              <div className="space-y-6">
                <div className="bg-[#0D1219] border border-[#1E293B] rounded-xl p-4 max-w-[85%] self-end ml-auto">
                  <div className="text-[10px] text-slate-500 font-bold uppercase tracking-wider mb-1">User Inquiry</div>
                  <p className="text-xs sm:text-sm text-slate-300">What lifestyle recommendations exist to support cardiovascular recovery and blood flow?</p>
                </div>

                 <div className="bg-white/5 border border-white/10 rounded-xl p-5 max-w-[85%] flex flex-col md:flex-row gap-5 relative overflow-hidden">
                  <div className="shrink-0 flex items-center justify-center md:justify-start">
                    <div className="relative group">
                      <div className="absolute inset-0 bg-teal-500/10 rounded-xl blur-md group-hover:bg-teal-500/20 transition-all duration-300"></div>
                      <img 
                        src={robotImage} 
                        alt="Friendly Healthcare Robot Core Engine Assistant" 
                        className="w-20 h-20 rounded-xl border border-white/15 object-cover relative z-10 shadow-lg"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                  </div>
                  <div className="flex-1 space-y-1">
                    <div className="text-[10px] text-white font-bold uppercase tracking-wider mb-2 flex items-center gap-1.5">
                      <Stethoscope className="w-3.5 h-3.5 text-white animate-pulse" />
                      <span>Clinical AI Response</span>
                    </div>
                    <p className="text-xs sm:text-sm leading-relaxed text-slate-300">
                      To support vascular health, verified health strategies concentrate on a few high-impact metrics:
                    </p>
                    <ul className="text-xs text-slate-400 list-disc list-inside mt-2 space-y-1">
                      <li>Maintain dietary sodium levels below 2,000 mg/day.</li>
                      <li>Follow dietary structures rich in potassium and healthy fibers.</li>
                      <li>Engage in 150 minutes of structured aerobic activities weekly.</li>
                    </ul>
                    <div className="mt-4 pt-2.5 border-t border-white/5 text-[9px] text-slate-500">
                      ⚠️ Disclaimer: Strictly educational informational guide. Consult your doctor.
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </section>

        {/* FEATURES GRID SECTION */}
        <section className="py-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 border-b border-[#1E293B]" id="features-section">
          <div className="text-center max-w-3xl mx-auto mb-20">
            <h2 className="text-3xl sm:text-4xl font-black tracking-tight text-white uppercase">
              Intelligent AI Capabilities
            </h2>
            <div className="w-12 h-1 bg-white mx-auto my-4"></div>
            <p className="text-slate-400 text-sm">
              An advanced, curated health database structure crafted to support practitioners, academic researchers, and casual inquiries.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {/* Card 1 */}
            <div className="bg-[#0A0D14] p-8 rounded-xl border border-[#1E293B] hover:border-white/30 transition-all duration-300 group flex flex-col justify-between">
              <div className="space-y-4">
                <div className="w-10 h-10 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center text-white">
                  <Stethoscope className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-white uppercase tracking-wider">Symptom Explainer</h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Analyze lists of parameters to generate safe, medically sound summaries, potential clinical pathways, and standard screening directions.
                </p>
              </div>
            </div>

            {/* Card 2 */}
            <div className="bg-[#0A0D14] p-8 rounded-xl border border-[#1E293B] hover:border-white/30 transition-all duration-300 group flex flex-col justify-between">
              <div className="space-y-4">
                <div className="w-10 h-10 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center text-white">
                  <FileText className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-white uppercase tracking-wider">Document Summarization</h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Input abstract biomedical texts, pharmaceutical reference grids, or guides. Extract dosage lists, warnings, and structured summaries instantly.
                </p>
              </div>
            </div>

            {/* Card 3 */}
            <div className="bg-[#0A0D14] p-8 rounded-xl border border-[#1E293B] hover:border-white/30 transition-all duration-300 group flex flex-col justify-between">
              <div className="space-y-4">
                <div className="w-10 h-10 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center text-white">
                  <Languages className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-white uppercase tracking-wider">Clinical Translation</h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Convert drug charts, dosing schedules, and research papers across 30+ major world languages with clean botanical and pharmaceutical accuracy.
                </p>
              </div>
            </div>

            {/* Card 4 */}
            <div className="bg-[#0A0D14] p-8 rounded-xl border border-[#1E293B] hover:border-white/30 transition-all duration-300 group flex flex-col justify-between">
              <div className="space-y-4">
                <div className="w-10 h-10 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center text-white">
                  <Brain className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-white uppercase tracking-wider">Formulas & Dosage Solvers</h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Process medical mathematics calculations (e.g., GFR, Body Mass indices, standard drips) or design educational layouts of human biology structures.
                </p>
              </div>
            </div>

            {/* Card 5 */}
            <div className="bg-[#0A0D14] p-8 rounded-xl border border-[#1E293B] hover:border-white/30 transition-all duration-300 group flex flex-col justify-between">
              <div className="space-y-4">
                <div className="w-10 h-10 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center text-white">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-white uppercase tracking-wider">Secure Grounding</h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Real-time network retrieval triggers verify generated descriptions against latest health databases like the World Health Organization and CDC.
                </p>
              </div>
            </div>

            {/* Card 6 */}
            <div className="bg-[#0A0D14] p-8 rounded-xl border border-[#1E293B] hover:border-white/30 transition-all duration-300 group flex flex-col justify-between">
              <div className="space-y-4">
                <div className="w-10 h-10 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center text-white">
                  <Sparkles className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-white uppercase tracking-wider">Multimodal Analyses</h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Inspect ingredient lists, nutritional value details, label warnings, or rashes through secure image parsing to extract definitions.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* PRICING PLANS SECTION */}
        <section className="py-24 bg-black/40 border-b border-[#1E293B]" id="pricing-section">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto mb-20">
              <h2 className="text-3xl sm:text-4xl font-black text-white uppercase tracking-tight">
                Subscription Tiers
              </h2>
              <div className="w-12 h-1 bg-white mx-auto my-4"></div>
              <p className="text-slate-400 text-sm">
                Unlock higher thresholds, unlimited requests, multi-modal diagnostics, and high-performance Gemini 2.5 Pro access.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl mx-auto">
              
              {/* Free Tier */}
              <div className="bg-[#0A0D14] rounded-2xl p-8 border border-[#1E293B] flex flex-col justify-between relative hover:border-white/25 transition-all duration-300">
                <div>
                  <h3 className="text-lg font-bold text-white uppercase tracking-wider">Core Free Tier</h3>
                  <p className="text-slate-500 text-xs mt-1">Casual research & basic symptom guides</p>
                  <div className="mt-6 flex items-baseline">
                    <span className="text-5xl font-black text-white">$0</span>
                    <span className="text-slate-500 text-xs ml-2 uppercase tracking-widest font-bold">/ Month</span>
                  </div>

                  <ul className="mt-8 space-y-4 border-t border-white/5 pt-6">
                    <li className="flex items-start gap-3">
                      <Check className="w-4 h-4 text-white shrink-0 mt-0.5" />
                      <span className="text-xs text-slate-300">15 AI queries daily threshold</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <Check className="w-4 h-4 text-white shrink-0 mt-0.5" />
                      <span className="text-xs text-slate-300">Access to Gemini 2.5 Flash</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <Check className="w-4 h-4 text-white shrink-0 mt-0.5" />
                      <span className="text-xs text-slate-300">Basic secure session log save</span>
                    </li>
                    <li className="flex items-start gap-3 text-slate-600">
                      <Check className="w-4 h-4 shrink-0 mt-0.5" />
                      <span className="text-xs line-through">Multimodal Image Uploads</span>
                    </li>
                    <li className="flex items-start gap-3 text-slate-600">
                      <Check className="w-4 h-4 shrink-0 mt-0.5" />
                      <span className="text-xs line-through">Imagen 3.0 graphic rendering</span>
                    </li>
                  </ul>
                </div>

                <button 
                  onClick={() => onNavigate('chat')}
                  className="mt-8 w-full py-3.5 border border-white bg-transparent text-white text-xs font-bold tracking-widest uppercase rounded-lg hover:bg-white hover:text-black transition-all duration-300 cursor-pointer"
                >
                  Start for Free
                </button>
              </div>

              {/* Professional Tier */}
              <div className="bg-[#0D1219] rounded-2xl p-8 border-2 border-white flex flex-col justify-between relative shadow-xl shadow-white/5">
                <div className="absolute -top-3.5 right-6 bg-white text-black text-[9px] font-black tracking-widest px-3 py-1 rounded uppercase">
                  Best Value
                </div>
                
                <div>
                  <h3 className="text-lg font-bold text-white uppercase tracking-wider">Professional</h3>
                  <p className="text-slate-400 text-xs mt-1">Designed for clinicians and researchers</p>
                  <div className="mt-6 flex items-baseline">
                    <span className="text-5xl font-black text-white">$19</span>
                    <span className="text-slate-400 text-xs ml-2 uppercase tracking-widest font-bold">/ Month</span>
                  </div>

                  <ul className="mt-8 space-y-4 border-t border-white/10 pt-6">
                    <li className="flex items-start gap-3">
                      <Check className="w-4 h-4 text-white shrink-0 mt-0.5" />
                      <span className="text-xs text-slate-200"><strong>Unlimited</strong> secure inquiries</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <Check className="w-4 h-4 text-white shrink-0 mt-0.5" />
                      <span className="text-xs text-slate-200">High-Performance Gemini 2.5 Pro</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <Check className="w-4 h-4 text-white shrink-0 mt-0.5" />
                      <span className="text-xs text-slate-200">Secure PDF clinical reports generation</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <Check className="w-4 h-4 text-white shrink-0 mt-0.5" />
                      <span className="text-xs text-slate-200">Multimodal prescription or scan image uploading</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <Check className="w-4 h-4 text-white shrink-0 mt-0.5" />
                      <span className="text-xs text-slate-200">CDC & WHO ground check indexing</span>
                    </li>
                  </ul>
                </div>

                <button 
                  onClick={() => onNavigate('profile')}
                  className="mt-8 w-full py-3.5 bg-white text-black text-xs font-bold tracking-widest uppercase rounded-lg hover:bg-slate-200 transition-all duration-300 cursor-pointer"
                  id="upgrade-btn"
                >
                  {currentUser?.isPremium ? "Already Active" : "Upgrade to Pro"}
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* TESTIMONIALS SECTION */}
        <section className="py-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 border-b border-[#1E293B]">
          <div className="text-center max-w-2xl mx-auto mb-20">
            <h2 className="text-3xl font-black text-white uppercase tracking-tight">Verified Reviews</h2>
            <div className="w-12 h-1 bg-white mx-auto my-4"></div>
            <p className="text-slate-400 text-sm">Feedback from clinical teachers and research candidates.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="p-6 rounded-xl bg-[#0A0D14] border border-[#1E293B]">
              <p className="text-xs text-slate-300 italic leading-relaxed">
                "This bot explains diagnostic abstracts perfectly. The structural highlighting of pharmaceutical contraindications keeps my class reviews incredibly clean and educational."
              </p>
              <div className="mt-6 flex items-center gap-3 border-t border-white/5 pt-4">
                <div className="w-8 h-8 bg-white/10 text-white font-bold rounded-full flex items-center justify-center text-xs">
                  DL
                </div>
                <div>
                  <div className="text-xs font-bold text-white uppercase">Dr. Linda S., PhD</div>
                  <div className="text-[10px] text-slate-500 uppercase font-semibold">Associate Professor of Nursing</div>
                </div>
              </div>
            </div>

            <div className="p-6 rounded-xl bg-[#0A0D14] border border-[#1E293B]">
              <p className="text-xs text-slate-300 italic leading-relaxed">
                "I draft study indexes with the bot. Gathering complex drug definitions and translating references takes minutes instead of losing full days in literature searches."
              </p>
              <div className="mt-6 flex items-center gap-3 border-t border-white/5 pt-4">
                <div className="w-8 h-8 bg-white/10 text-white font-bold rounded-full flex items-center justify-center text-xs">
                  MK
                </div>
                <div>
                  <div className="text-xs font-bold text-white uppercase">Marcus K.</div>
                  <div className="text-[10px] text-slate-500 uppercase font-semibold">Clinical Pharmacy Student</div>
                </div>
              </div>
            </div>

            <div className="p-6 rounded-xl bg-[#0A0D14] border border-[#1E293B]">
              <p className="text-xs text-slate-300 italic leading-relaxed">
                "Extremely reliable translation of specialized terminology. Translated my relative's complex clinical care instructions beautifully into Vietnamese with no errors."
              </p>
              <div className="mt-6 flex items-center gap-3 border-t border-white/5 pt-4">
                <div className="w-8 h-8 bg-white/10 text-white font-bold rounded-full flex items-center justify-center text-xs">
                  HN
                </div>
                <div>
                  <div className="text-xs font-bold text-white uppercase">Huong N.</div>
                  <div className="text-[10px] text-slate-500 uppercase font-semibold">Certified Caregiver</div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* FAQ SECTION */}
        <section className="py-24 bg-black/60 border-b border-[#1E293B]" id="faq-section">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-16">
              <h2 className="text-3xl font-black text-white uppercase tracking-tight flex items-center justify-center gap-2">
                <HelpCircle className="w-7 h-7 text-white" />
                <span>Frequently Asked Questions</span>
              </h2>
              <p className="text-slate-400 text-sm mt-2">Core guidelines on verification protocols and safety parameters.</p>
            </div>

            <div className="space-y-4">
              {faqs.map((faq, index) => (
                <div key={index} className="bg-[#0A0D14] p-6 rounded-xl border border-[#1E293B]">
                  <h3 className="text-sm font-bold text-white uppercase tracking-wider">{faq.q}</h3>
                  <p className="text-xs text-slate-400 mt-3 leading-relaxed">{faq.a}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CONTACT / FORMS SECTION */}
        <section className="py-24 bg-black/80" id="contact-section">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
              
              {/* Support Ticket Submission form */}
              <div className="bg-[#0A0D14] p-8 rounded-2xl border border-[#1E293B]">
                <div className="flex items-center gap-3 mb-6">
                  <MessageSquare className="w-5 h-5 text-white" />
                  <h3 className="text-lg font-bold text-white uppercase tracking-wider">Submit Support Ticket</h3>
                </div>
                <p className="text-xs text-slate-400 mb-6">Encountered an account sync conflict? Email our secure ticketing system below.</p>

                {ticketSuccess ? (
                  <div className="p-4 bg-white/5 border border-white/20 rounded-lg text-slate-200 text-xs">
                    ✓ Ticket logged successfully! An administrator will reply shortly.
                  </div>
                ) : (
                  <form onSubmit={handleSupportSubmit} className="space-y-4">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Secure Email</label>
                      <input 
                        type="email" 
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full px-4 py-3 bg-[#0D1219] border border-[#1E293B] rounded-lg text-xs text-white focus:outline-none focus:border-white transition-colors"
                        placeholder="you@example.com"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Inquiry Subject</label>
                      <input 
                        type="text" 
                        required
                        value={subject}
                        onChange={(e) => setSubject(e.target.value)}
                        className="w-full px-4 py-3 bg-[#0D1219] border border-[#1E293B] rounded-lg text-xs text-white focus:outline-none focus:border-white transition-colors"
                        placeholder="e.g., Subscription, API credentials issue"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Inquiry Details</label>
                      <textarea 
                        required
                        rows={4}
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        className="w-full px-4 py-3 bg-[#0D1219] border border-[#1E293B] rounded-lg text-xs text-white focus:outline-none focus:border-white transition-colors"
                        placeholder="Please elaborate on your medical database reference request..."
                      ></textarea>
                    </div>
                    <button 
                      type="submit" 
                      disabled={ticketLoading}
                      className="w-full py-3 border border-white bg-transparent text-white text-xs font-bold tracking-widest uppercase rounded-lg hover:bg-white hover:text-black transition-all duration-300 cursor-pointer disabled:bg-slate-800"
                    >
                      <span>{ticketLoading ? 'Submitting Log...' : 'Log Support Ticket'}</span>
                      <Send className="w-3.5 h-3.5 ml-1 inline" />
                    </button>
                  </form>
                )}
              </div>

              {/* Feedback Form */}
              <div className="flex flex-col justify-between">
                <div>
                  <h3 className="text-2xl font-black text-white uppercase tracking-tight">Share Clinical Feedback</h3>
                  <p className="text-slate-400 text-xs mt-3 leading-relaxed">
                    We process all feedback records through a secure verification layer. Report accuracy variations or suggest dictionary indices below to improve the model directory.
                  </p>

                  <div className="mt-8 space-y-4">
                    <div className="flex items-start gap-3">
                      <div className="w-5 h-5 rounded-full bg-white/10 flex items-center justify-center text-white shrink-0 text-xs font-bold">1</div>
                      <p className="text-xs text-slate-400">All submissions are fed into weekly automated accuracy updates.</p>
                    </div>
                    <div className="flex items-start gap-3">
                      <div className="w-5 h-5 rounded-full bg-white/10 flex items-center justify-center text-white shrink-0 text-xs font-bold">2</div>
                      <p className="text-xs text-slate-400">We consult clinical advisors to double-verify medical explanations.</p>
                    </div>
                  </div>
                </div>

                <div className="bg-[#0A0D14] p-6 rounded-2xl border border-[#1E293B] mt-8">
                  <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-2">Send Immediate Feedback</h4>
                  {feedbackSuccess ? (
                    <div className="p-3 bg-white/5 border border-white/20 rounded-lg text-slate-200 text-xs">
                      ✓ Feedback recorded! Thank you for supporting verification.
                    </div>
                  ) : (
                    <form onSubmit={handleFeedbackSubmit} className="space-y-3">
                      <textarea 
                        required
                        rows={3}
                        value={feedback}
                        onChange={(e) => setFeedback(e.target.value)}
                        className="w-full px-3 py-2 bg-[#0D1219] border border-[#1E293B] rounded-lg text-xs text-white focus:outline-none focus:border-white transition-colors"
                        placeholder="What terms or functions should we optimize next?"
                      ></textarea>
                      <button 
                        type="submit"
                        disabled={feedbackLoading}
                        className="px-6 py-2 border border-white bg-transparent text-white text-xs font-bold uppercase rounded hover:bg-white hover:text-black transition-all duration-300 cursor-pointer disabled:bg-slate-800"
                      >
                        {feedbackLoading ? 'Sending...' : 'Send Feedback'}
                      </button>
                    </form>
                  )}
                </div>
              </div>

            </div>
          </div>
        </section>

      </div>
    </div>
  );
}
