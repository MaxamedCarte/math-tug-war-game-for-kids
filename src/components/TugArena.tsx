import { AnimatePresence, motion } from 'framer-motion';
import type { PlayerConfig } from '../engine/types';
import { Character, type Mood } from './Character';

interface Props {
  rope: number;
  winSteps: number;
  players: PlayerConfig[];
  moods: [Mood, Mood];
  /** Increments every time the rope moves; drives the dust + "PULL!" effects. */
  pullKey: number;
  lastPuller: number | null;
  /** Winner of the game once it's finished (drives the funny ending). */
  winner: number | 'draw' | null;
}

/** Ribbon travels at most this far (in % of the arena width) from the centre. */
const MAX_SHIFT = 26;
/** Rope (wider than the arena) is 180% of arena width; framer x% is relative to it. */
const ROPE_WIDTH = 1.8;

export function TugArena({ rope, winSteps, players, moods, pullKey, lastPuller, winner }: Props) {
  const step = MAX_SHIFT / winSteps;
  const shift = rope * step; // negative = toward P1 (left)
  const loser = typeof winner === 'number' ? 1 - winner : null;

  return (
    <div
      className="relative h-full min-h-[120px] short:min-h-0 w-full overflow-hidden rounded-[28px] border-4 border-white/80 bg-gradient-to-b from-[#c8f0ff] to-[#eafaff] shadow-[inset_0_-10px_0_rgba(0,0,0,0.04)]"
      role="img"
      aria-label={`Rope position: ${
        rope === 0 ? 'in the middle' : `${Math.abs(rope)} of ${winSteps} steps toward ${players[rope < 0 ? 0 : 1].name}`
      }`}
    >
      {/* hills */}
      <div className="absolute -bottom-6 left-[-10%] h-[45%] w-[60%] rounded-[50%] bg-[#a8e88b]" />
      <div className="absolute -bottom-8 right-[-10%] h-[50%] w-[65%] rounded-[50%] bg-[#94df74]" />
      {/* ground */}
      <div className="absolute inset-x-0 bottom-0 h-[24%] bg-grass">
        <div className="absolute inset-x-0 top-0 h-2 bg-grass-dark/40" />
      </div>
      {/* mud puddle in the middle */}
      <div className="absolute bottom-[8%] left-1/2 h-[10%] w-[18%] -translate-x-1/2 rounded-[50%] bg-[#9b6a3c] shadow-[inset_0_4px_0_rgba(0,0,0,0.2)]">
        <div className="absolute left-[20%] top-[25%] h-[30%] w-[25%] rounded-full bg-white/20" />
      </div>

      {/* step markers + win lines (fixed on the ground) */}
      {Array.from({ length: winSteps * 2 + 1 }, (_, i) => {
        const k = i - winSteps;
        const isWin = Math.abs(k) === winSteps;
        const left = 50 + k * step;
        const color = k < 0 ? 'bg-p1' : k > 0 ? 'bg-p2' : 'bg-white';
        return (
          <div key={k} className="absolute bottom-[14%]" style={{ left: `${left}%` }}>
            {isWin ? (
              <div className="relative -translate-x-1/2">
                <div className={`h-12 w-1.5 rounded-full sm:h-16 ${k < 0 ? 'bg-p1-dark' : 'bg-p2-dark'}`} />
                <motion.div
                  className={`absolute top-0 h-5 w-7 sm:h-6 sm:w-9 ${k < 0 ? 'right-1.5 bg-p1' : 'left-1.5 bg-p2'}`}
                  style={{ clipPath: k < 0 ? 'polygon(100% 0, 0 50%, 100% 100%)' : 'polygon(0 0, 100% 50%, 0 100%)' }}
                  animate={{ scaleX: [1, 0.85, 1] }}
                  transition={{ repeat: Infinity, duration: 1.2 }}
                />
              </div>
            ) : (
              <div className={`h-3 w-3 -translate-x-1/2 rounded-full border-2 border-white/80 ${color}`} />
            )}
          </div>
        );
      })}

      {/* the rope — slides through the characters' hands */}
      <motion.div
        className="absolute top-[64%] h-[clamp(10px,2.2vh,16px)] -translate-y-1/2"
        style={{ left: '-40%', width: `${ROPE_WIDTH * 100}%` }}
        animate={{ x: `${shift / ROPE_WIDTH}%` }}
        transition={{ type: 'spring', stiffness: 140, damping: 14, mass: 1.1 }}
      >
        <div className="rope-texture h-full w-full rounded-full border-2 border-rope-dark shadow-[0_4px_0_rgba(0,0,0,0.15)]" />
        {/* centre ribbon */}
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2">
          <motion.div
            key={pullKey}
            initial={{ rotate: lastPuller === 0 ? 25 : lastPuller === 1 ? -25 : 0 }}
            animate={{ rotate: 0 }}
            transition={{ type: 'spring', stiffness: 200, damping: 6 }}
            style={{ originY: 0 }}
            className="flex flex-col items-center"
          >
            <div className="h-[clamp(22px,5vh,40px)] w-[clamp(18px,3vw,28px)] rounded-b-lg border-2 border-ink bg-berry [clip-path:polygon(0_0,100%_0,100%_100%,50%_78%,0_100%)]" />
          </motion.div>
        </div>
      </motion.div>

      {/* players */}
      {[0, 1].map((p) => {
        const isLoser = loser === p;
        const isWinner = winner === p;
        // Characters drift a little with the rope; the loser gets dragged into the mud.
        const drift = shift * 0.12;
        const x = isLoser ? `${p === 0 ? 30 : -30}%` : `${drift}%`;
        return (
          <motion.div
            key={p}
            className="pointer-events-none absolute inset-0"
            animate={{ x }}
            transition={isLoser ? { duration: 0.9, ease: [0.5, 0, 0.75, 0] } : { type: 'spring', stiffness: 160, damping: 16 }}
          >
          <motion.div
            className="absolute bottom-[10%] aspect-[120/140] max-h-[70%] w-[17%]"
            style={p === 0 ? { left: '4%' } : { right: '4%' }}
            animate={{ rotate: isLoser ? (p === 0 ? 70 : -70) : 0, y: isLoser ? '22%' : 0 }}
            transition={{ duration: 0.9, delay: isLoser ? 0.5 : 0 }}
          >
            <Character
              id={players[p].character}
              mood={isWinner ? 'happy' : isLoser ? 'dizzy' : moods[p]}
              facing={p === 0 ? 'right' : 'left'}
              holdingRope={!isWinner}
              className="h-full w-full"
            />
            {isLoser && (
              <motion.div
                className="absolute -bottom-2 left-1/2 flex -translate-x-1/2 gap-1"
                initial={{ opacity: 0, scale: 0 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.85 }}
              >
                {[0, 1, 2, 3].map((i) => (
                  <motion.span
                    key={i}
                    className="block h-3 w-3 rounded-full bg-[#9b6a3c]"
                    animate={{ y: [0, -30 - i * 6, 0], x: (i - 1.5) * 14 }}
                    transition={{ delay: 0.85, duration: 0.6 }}
                  />
                ))}
              </motion.div>
            )}
          </motion.div>
          </motion.div>
        );
      })}

      {/* PULL! pop + dust */}
      <AnimatePresence>
        {lastPuller !== null && winner === null && (
          <motion.div
            key={pullKey}
            className={`pointer-events-none absolute top-[10%] text-[clamp(18px,3.4vw,34px)] font-bold ${
              lastPuller === 0 ? 'left-[14%] text-p1' : 'right-[14%] text-p2'
            }`}
            initial={{ scale: 0.3, opacity: 0, y: 10 }}
            animate={{ scale: [0.3, 1.25, 1], opacity: [0, 1, 1, 0], y: -10 }}
            transition={{ duration: 1.1 }}
          >
            <span className="text-outline" style={{ WebkitTextStrokeWidth: 5 }}>
              PULL!
            </span>
          </motion.div>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {lastPuller !== null && (
          <motion.div
            key={`dust-${pullKey}`}
            className="pointer-events-none absolute bottom-[10%] flex gap-1"
            style={lastPuller === 0 ? { left: '4%' } : { right: '4%' }}
            initial={{ opacity: 1 }}
            animate={{ opacity: 0 }}
            transition={{ duration: 0.8 }}
          >
            {[0, 1, 2].map((i) => (
              <motion.span
                key={i}
                className="block h-4 w-4 rounded-full bg-[#e8d5b5]"
                initial={{ scale: 0.4, x: 0, y: 0 }}
                animate={{ scale: 1.6, x: (lastPuller === 0 ? -1 : 1) * (10 + i * 12), y: -6 - i * 4 }}
                transition={{ duration: 0.7 }}
              />
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
