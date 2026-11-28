import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';
import { useMemo, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { play } from '../audio/sound';

type Tone = 'sun' | 'berry' | 'mint' | 'grape' | 'p1' | 'p2' | 'white' | 'sky';

const TONES: Record<Tone, string> = {
  sun: 'bg-sun border-sun-dark text-ink',
  berry: 'bg-berry border-berry-dark text-white',
  mint: 'bg-mint border-mint-dark text-white',
  grape: 'bg-grape border-grape-dark text-white',
  p1: 'bg-p1 border-p1-dark text-white',
  p2: 'bg-p2 border-p2-dark text-white',
  white: 'bg-white border-[#c9d3e6] text-ink',
  sky: 'bg-sky-light border-[#8cc6e6] text-ink',
};

interface BtnProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  tone?: Tone;
  children: ReactNode;
  silent?: boolean;
}

export function Button({ tone = 'sun', className = '', children, onClick, silent, ...rest }: BtnProps) {
  return (
    <button
      type="button"
      className={`btn-3d rounded-2xl border-2 font-semibold shadow-[0_6px_14px_rgba(43,45,66,0.15)] ${TONES[tone]} ${className}`}
      onClick={(e) => {
        if (!silent) play('tap');
        onClick?.(e);
      }}
      {...rest}
    >
      {children}
    </button>
  );
}

export function Card({ className = '', children }: { className?: string; children: ReactNode }) {
  return (
    <div className={`rounded-[28px] border-4 border-white/80 bg-white/90 shadow-[0_10px_30px_rgba(43,45,66,0.12)] backdrop-blur ${className}`}>
      {children}
    </div>
  );
}

export function Modal({ open, onClose, title, children, wide = false }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 p-3 sm:items-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            className={`max-h-[92dvh] w-full overflow-y-auto rounded-[28px] border-4 border-white bg-[#fffaf0] p-5 shadow-2xl ${wide ? 'max-w-3xl' : 'max-w-lg'}`}
            initial={{ y: 60, scale: 0.9 }}
            animate={{ y: 0, scale: 1 }}
            exit={{ y: 60, scale: 0.9 }}
            transition={{ type: 'spring', stiffness: 380, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 className="text-2xl font-bold">{title}</h2>
              <button
                type="button"
                onClick={onClose}
                className="grid h-11 w-11 place-items-center rounded-full bg-ink/10 hover:bg-ink/20"
                aria-label="Close"
              >
                <X className="h-6 w-6" />
              </button>
            </div>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

const CONFETTI_COLORS = ['#FF8A3D', '#3DA5FF', '#FFD23F', '#FF4D6D', '#34C77B', '#A77BFF', '#FF6FB5'];

/** Lightweight confetti burst made of animated divs. */
export function Confetti({ count = 90, burstKey = 0 }: { count?: number; burstKey?: number }) {
  const pieces = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        id: `${burstKey}-${i}`,
        x: Math.random() * 100,
        drift: (Math.random() - 0.5) * 30,
        delay: Math.random() * 0.8,
        duration: 2.4 + Math.random() * 2,
        rotate: Math.random() * 720 - 360,
        size: 8 + Math.random() * 10,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        round: Math.random() > 0.6,
      })),
    [count, burstKey],
  );
  return (
    <div className="pointer-events-none fixed inset-0 z-40 overflow-hidden" aria-hidden="true">
      {pieces.map((p) => (
        <motion.span
          key={p.id}
          className="absolute top-0 block"
          style={{
            left: `${p.x}%`,
            width: p.size,
            height: p.round ? p.size : p.size * 0.45,
            background: p.color,
            borderRadius: p.round ? '50%' : 3,
          }}
          initial={{ y: -40, x: 0, rotate: 0, opacity: 1 }}
          animate={{ y: '105vh', x: `${p.drift}vw`, rotate: p.rotate, opacity: [1, 1, 0.9] }}
          transition={{ duration: p.duration, delay: p.delay, ease: [0.2, 0.6, 0.4, 1] }}
        />
      ))}
    </div>
  );
}

/** Decorative sky: soft clouds and a smiling sun. */
export function SkyBackdrop() {
  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden" aria-hidden="true">
      <motion.div
        className="absolute -top-10 right-[6%] h-36 w-36 rounded-full bg-sun shadow-[0_0_80px_30px_rgba(255,210,63,0.5)]"
        animate={{ rotate: 360 }}
        transition={{ repeat: Infinity, duration: 60, ease: 'linear' }}
      />
      {[
        { top: '8%', left: '-10%', scale: 1, dur: 70 },
        { top: '22%', left: '-30%', scale: 0.7, dur: 90 },
        { top: '4%', left: '-50%', scale: 0.8, dur: 110 },
      ].map((c, i) => (
        <motion.div
          key={i}
          className="absolute"
          style={{ top: c.top, left: c.left, scale: c.scale }}
          animate={{ x: ['0vw', '160vw'] }}
          transition={{ repeat: Infinity, duration: c.dur, ease: 'linear', delay: -i * 25 }}
        >
          <div className="relative h-16 w-44">
            <div className="absolute bottom-0 h-10 w-44 rounded-full bg-white/90" />
            <div className="absolute bottom-3 left-6 h-14 w-16 rounded-full bg-white/90" />
            <div className="absolute bottom-2 left-20 h-16 w-20 rounded-full bg-white/90" />
          </div>
        </motion.div>
      ))}
      <div className="absolute -bottom-24 -left-20 h-60 w-[70%] rounded-[50%] bg-grass/70" />
      <div className="absolute -bottom-28 -right-24 h-64 w-[75%] rounded-[50%] bg-grass-dark/50" />
    </div>
  );
}

export function Stars({ count, max = 3, className = '' }: { count: number; max?: number; className?: string }) {
  return (
    <span className={`inline-flex gap-0.5 ${className}`} aria-label={`${count} of ${max} stars`}>
      {Array.from({ length: max }, (_, i) => (
        <span key={i} className={i < count ? '' : 'opacity-25 grayscale'}>
          ⭐
        </span>
      ))}
    </span>
  );
}
