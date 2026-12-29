import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Maximize, Pause, Play } from 'lucide-react';

// Pictures and clips live in public/media, so they play inside this website.
export const medicineImage = (name: string) => `media/${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.webp`;
export const clip = (name: string) => `media/${name}.mp4`;
export const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export const Logo = ({ big }: { big?: boolean }) => (
  <span className={`inline-flex items-center font-display text-cream ${big ? 'flex-col gap-2 text-5xl sm:text-6xl' : 'gap-2 text-2xl sm:text-3xl'}`}>
    <span className="logo3d"><img src="media/logo.webp" alt="" className={big ? 'w-24 h-24' : 'w-11 h-11 sm:w-14 sm:h-14'} /></span>Healthcare Bot
  </span>
);

// A silent looping clip. It plays only while it is on screen.
export function Clip({ name, label, className = '', active = true, controls }: { name: string; label: string; className?: string; active?: boolean; controls?: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [on, setOn] = useState(() => !calm());
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const o = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { threshold: 0.2 });
    o.observe(ref.current!);
    return () => o.disconnect();
  }, []);
  useEffect(() => { const v = ref.current!; if (on && seen && active) v.play().catch(() => {}); else v.pause(); }, [on, seen, active]);
  const video = <video ref={ref} src={active || seen ? clip(name) : undefined} poster={`media/${name}.jpg`} aria-label={label} muted loop playsInline preload="none" className={controls ? 'absolute inset-0 w-full h-full object-cover' : className} />;
  if (!controls) return video;
  const b = 'w-11 h-11 rounded-full bg-ink/75 text-cream grid place-items-center hover:bg-ink';
  return <div className={`relative overflow-hidden ${className}`}>{video}<div className="absolute left-3 bottom-3 flex gap-2"><button aria-label={`${on ? 'Pause' : 'Play'} ${label}`} onClick={() => setOn(!on)} className={b}>{on ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}</button><button aria-label={`Full screen ${label}`} onClick={() => ref.current?.requestFullscreen?.()} className={b}><Maximize className="w-5 h-5" /></button></div></div>;
}

export const Arrows = ({ at, of, go }: { at: number; of: number; go: (step: number) => void }) => {
  const two = (n: number) => String(n).padStart(2, '0');
  return <div className="flex items-center gap-2 tabular-nums"><button aria-label="Previous" onClick={() => go(-1)} className="w-11 h-11 grid place-items-center rounded-full border border-current"><ArrowLeft /></button>{two(at + 1)} / {two(of)}<button aria-label="Next" onClick={() => go(1)} className="w-11 h-11 grid place-items-center rounded-full border border-current"><ArrowRight /></button></div>;
};
