import { motion, type TargetAndTransition } from 'framer-motion';
import type { CharacterId } from '../engine/types';

export type Mood = 'idle' | 'pull' | 'happy' | 'dizzy' | 'think' | 'cheer';

interface Palette {
  body: string;
  shade: string;
  belly: string;
  accent: string;
}

export const CHARACTERS: Record<CharacterId, { name: string; palette: Palette }> = {
  zuzu: { name: 'Zuzu', palette: { body: '#FF8A3D', shade: '#D9621A', belly: '#FFD9B8', accent: '#FFD23F' } },
  bloop: { name: 'Bloop', palette: { body: '#3DA5FF', shade: '#1C78D4', belly: '#CFE8FF', accent: '#FF6FB5' } },
  pip: { name: 'Pip', palette: { body: '#34C77B', shade: '#1F9A59', belly: '#CFF5DF', accent: '#7ED957' } },
  mox: { name: 'Mox', palette: { body: '#A77BFF', shade: '#7A4FE0', belly: '#E8DCFF', accent: '#FFD23F' } },
};

export const CHARACTER_IDS = Object.keys(CHARACTERS) as CharacterId[];

interface Props {
  id: CharacterId;
  mood?: Mood;
  /** Which way the character faces (toward the rope). */
  facing?: 'left' | 'right';
  className?: string;
  /** Draw an arm stretched out to hold the rope. */
  holdingRope?: boolean;
}

function Accessory({ id, p }: { id: CharacterId; p: Palette }) {
  switch (id) {
    case 'zuzu':
      return (
        <g>
          <path d="M52 30 L60 6 L68 30 Z" fill={p.accent} stroke="#2B2D42" strokeWidth="3" strokeLinejoin="round" />
          <circle cx="60" cy="9" r="2" fill="#fff" />
        </g>
      );
    case 'bloop':
      return (
        <g stroke="#2B2D42" strokeWidth="3" strokeLinecap="round">
          <path d="M46 34 Q40 18 32 12" fill="none" />
          <path d="M74 34 Q80 18 88 12" fill="none" />
          <circle cx="31" cy="11" r="6" fill={p.accent} />
          <circle cx="89" cy="11" r="6" fill={p.accent} />
        </g>
      );
    case 'pip':
      return (
        <g stroke="#2B2D42" strokeWidth="3" strokeLinejoin="round">
          <path d="M60 32 L60 18" strokeLinecap="round" />
          <path d="M60 20 Q46 6 38 16 Q48 26 60 20 Z" fill={p.accent} />
          <path d="M60 20 Q74 4 84 12 Q74 26 60 20 Z" fill={p.accent} />
        </g>
      );
    case 'mox':
      return (
        <g stroke="#2B2D42" strokeWidth="3" strokeLinejoin="round">
          <path d="M24 46 L28 14 L50 34 Z" fill={p.body} />
          <path d="M96 46 L92 14 L70 34 Z" fill={p.body} />
          <path d="M31 36 L32 24 L41 32 Z" fill="#FF9EC9" stroke="none" />
          <path d="M89 36 L88 24 L79 32 Z" fill="#FF9EC9" stroke="none" />
        </g>
      );
  }
}

function Eyes({ mood }: { mood: Mood }) {
  if (mood === 'happy' || mood === 'cheer') {
    return (
      <g stroke="#2B2D42" strokeWidth="4.5" strokeLinecap="round" fill="none">
        <path d="M37 64 Q45 54 53 64" />
        <path d="M67 64 Q75 54 83 64" />
      </g>
    );
  }
  if (mood === 'dizzy') {
    return (
      <g stroke="#2B2D42" strokeWidth="3.5" strokeLinecap="round" fill="none">
        <path d="M45 62 m-8 0 a8 8 0 1 0 16 0 a6 6 0 1 0 -12 0 a4 4 0 1 0 8 0" />
        <path d="M75 62 m-8 0 a8 8 0 1 0 16 0 a6 6 0 1 0 -12 0 a4 4 0 1 0 8 0" />
      </g>
    );
  }
  const squint = mood === 'pull';
  return (
    <g>
      <ellipse cx="45" cy="62" rx="11" ry={squint ? 8 : 12} fill="#fff" stroke="#2B2D42" strokeWidth="3" />
      <ellipse cx="75" cy="62" rx="11" ry={squint ? 8 : 12} fill="#fff" stroke="#2B2D42" strokeWidth="3" />
      <circle cx={mood === 'think' ? 47 : 49} cy={mood === 'think' ? 57 : 63} r="5.5" fill="#2B2D42" />
      <circle cx={mood === 'think' ? 77 : 79} cy={mood === 'think' ? 57 : 63} r="5.5" fill="#2B2D42" />
      <circle cx={mood === 'think' ? 49 : 51} cy={mood === 'think' ? 55 : 61} r="1.8" fill="#fff" />
      <circle cx={mood === 'think' ? 79 : 81} cy={mood === 'think' ? 55 : 61} r="1.8" fill="#fff" />
      {squint && (
        <g stroke="#2B2D42" strokeWidth="4" strokeLinecap="round">
          <path d="M33 50 L55 54" />
          <path d="M87 50 L65 54" />
        </g>
      )}
    </g>
  );
}

function Mouth({ mood }: { mood: Mood }) {
  switch (mood) {
    case 'pull':
      return (
        <g>
          <rect x="44" y="80" width="32" height="13" rx="5" fill="#fff" stroke="#2B2D42" strokeWidth="3" />
          <path d="M52 80 V93 M60 80 V93 M68 80 V93" stroke="#2B2D42" strokeWidth="2" />
        </g>
      );
    case 'happy':
    case 'cheer':
      return (
        <g>
          <path d="M42 78 Q60 104 78 78 Z" fill="#7A1F35" stroke="#2B2D42" strokeWidth="3" strokeLinejoin="round" />
          <path d="M50 90 Q60 84 70 90 Q66 97 60 97 Q54 97 50 90 Z" fill="#FF6F91" />
        </g>
      );
    case 'dizzy':
      return <path d="M44 86 Q50 80 56 86 T68 86 T78 84" stroke="#2B2D42" strokeWidth="3.5" fill="none" strokeLinecap="round" />;
    case 'think':
      return <ellipse cx="62" cy="86" rx="5" ry="6" fill="#7A1F35" stroke="#2B2D42" strokeWidth="3" />;
    default:
      return <path d="M46 82 Q60 96 74 82" stroke="#2B2D42" strokeWidth="4" fill="none" strokeLinecap="round" />;
  }
}

const moodMotion: Record<Mood, TargetAndTransition> = {
  idle: { y: [0, -3, 0], rotate: 0, transition: { repeat: Infinity, duration: 2.2, ease: 'easeInOut' } },
  think: { y: [0, -2, 0], rotate: [0, -3, 0, 3, 0], transition: { repeat: Infinity, duration: 3, ease: 'easeInOut' } },
  pull: { y: [0, 2, 0], rotate: -14, transition: { y: { repeat: Infinity, duration: 0.35 }, rotate: { type: 'spring', stiffness: 300, damping: 12 } } },
  happy: { y: [0, -22, 0], rotate: [0, -6, 6, 0], transition: { repeat: Infinity, duration: 0.7, ease: 'easeOut' } },
  cheer: { y: [0, -10, 0], rotate: 0, transition: { repeat: Infinity, duration: 0.5, ease: 'easeOut' } },
  dizzy: { rotate: [0, 10, -10, 8, -8, 0], y: 4, transition: { repeat: Infinity, duration: 1.4 } },
};

export function Character({ id, mood = 'idle', facing = 'right', className = '', holdingRope = false }: Props) {
  const p = CHARACTERS[id].palette;
  const flip = facing === 'left';
  return (
    <motion.div
      className={`relative ${className}`}
      animate={moodMotion[mood]}
      style={{ originY: 1, scaleX: flip ? -1 : 1 }}
    >
      <svg viewBox="0 0 120 140" className="h-full w-full overflow-visible" aria-hidden="true">
        {/* shadow */}
        <ellipse cx="60" cy="134" rx="40" ry="6" fill="#000" opacity="0.15" />
        {/* feet */}
        <ellipse cx="42" cy="126" rx="14" ry="9" fill={p.shade} stroke="#2B2D42" strokeWidth="3" />
        <ellipse cx="78" cy="126" rx="14" ry="9" fill={p.shade} stroke="#2B2D42" strokeWidth="3" />
        <Accessory id={id} p={p} />
        {/* back arm */}
        {holdingRope && (
          <path d="M70 96 Q96 92 112 90" stroke={p.shade} strokeWidth="13" strokeLinecap="round" fill="none" />
        )}
        {/* body */}
        <path
          d="M60 28 C96 28 106 58 106 84 C106 112 88 124 60 124 C32 124 14 112 14 84 C14 58 24 28 60 28 Z"
          fill={p.body}
          stroke="#2B2D42"
          strokeWidth="3.5"
        />
        <ellipse cx="60" cy="100" rx="28" ry="20" fill={p.belly} />
        <ellipse cx="36" cy="44" rx="9" ry="5" fill="#fff" opacity="0.45" transform="rotate(-30 36 44)" />
        {/* cheeks */}
        <ellipse cx="30" cy="80" rx="7" ry="4.5" fill="#FF6F91" opacity="0.55" />
        <ellipse cx="90" cy="80" rx="7" ry="4.5" fill="#FF6F91" opacity="0.55" />
        <Eyes mood={mood} />
        <Mouth mood={mood} />
        {/* front arm */}
        {holdingRope ? (
          <g>
            <path d="M52 92 Q84 96 110 92" stroke={p.body} strokeWidth="14" strokeLinecap="round" fill="none" />
            <path d="M52 92 Q84 96 110 92" stroke="#2B2D42" strokeWidth="3" strokeLinecap="round" fill="none" opacity="0.35" />
            <circle cx="112" cy="91" r="9" fill={p.body} stroke="#2B2D42" strokeWidth="3" />
          </g>
        ) : mood === 'happy' || mood === 'cheer' ? (
          <g stroke={p.body} strokeWidth="13" strokeLinecap="round" fill="none">
            <path d="M18 78 Q6 56 10 40" />
            <path d="M102 78 Q114 56 110 40" />
          </g>
        ) : (
          <g stroke={p.body} strokeWidth="13" strokeLinecap="round" fill="none">
            <path d="M18 80 Q8 94 14 106" />
            <path d="M102 80 Q112 94 106 106" />
          </g>
        )}
      </svg>
    </motion.div>
  );
}
