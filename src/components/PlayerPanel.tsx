import type { ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Delete } from 'lucide-react';
import type { Attempt, PlayerConfig } from '../engine/types';
import { Character, type Mood } from './Character';

const MAX_DIGITS = 5;

export const CORRECT_CHEERS = ['You got it!', 'Super star!', 'Math wizard!', 'Brilliant!', 'Awesome pull!', 'Wow, speedy!'];
export const TRY_CHEERS = ['Nice try!', 'Good thinking!', 'Almost!', 'Keep going!', 'You’ll get the next one!'];

export function cheer(list: string[], seed: number) {
  return list[Math.abs(seed) % list.length];
}

interface Props {
  index: number;
  player: PlayerConfig;
  entry: string;
  attempt: Attempt;
  /** Can the player type & submit right now? */
  active: boolean;
  /** Round is over and someone else won it. */
  beaten: boolean;
  pulls: number;
  winSteps: number;
  correct: number;
  round: number;
  practice?: boolean;
  keyHint?: string;
  mood: Mood;
  /** Multiple-choice options; when set, answer buttons replace the number pad. */
  choices?: string[];
  onChoice?: (n: number) => void;
  onDigit: (d: string) => void;
  onDelete: () => void;
  onSubmit: () => void;
}

/** Single letters, digits and pictures are shown large on the answer buttons. */
const PICTURE_ONLY = /^(?:\p{Extended_Pictographic}|\u200d|\ufe0f|\s)+$/u;
function isBig(c: string) {
  return c.length <= 2 || PICTURE_ONLY.test(c);
}

export function PlayerPanel(props: Props) {
  const { index, player, entry, attempt, active, beaten, pulls, winSteps, correct, round, practice, keyHint, mood, choices } = props;
  const isP1 = index === 0;
  const theme = isP1
    ? { bg: 'bg-p1-light', ring: 'border-p1', text: 'text-p1-dark', key: 'bg-white border-p1/50 text-p1-dark', go: 'bg-p1 border-p1-dark' }
    : { bg: 'bg-p2-light', ring: 'border-p2', text: 'text-p2-dark', key: 'bg-white border-p2/50 text-p2-dark', go: 'bg-p2 border-p2-dark' };

  let banner: { text: string; emoji: string; cls: string } | null = null;
  if (attempt.status === 'correct') banner = { text: cheer(CORRECT_CHEERS, round + index), emoji: '🎉', cls: 'bg-mint text-white' };
  else if (attempt.status === 'wrong')
    banner = {
      text: practice ? cheer(TRY_CHEERS, round) : `${cheer(TRY_CHEERS, round + index)} Watch for the answer`,
      emoji: '🌱',
      cls: 'bg-grape text-white',
    };
  else if (beaten) banner = { text: 'So close! Keep pulling!', emoji: '💪', cls: 'bg-ink/80 text-white' };

  const digitKeys = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

  return (
    <section
      className={`relative flex min-h-0 flex-col gap-[clamp(4px,1vh,10px)] rounded-[24px] border-4 ${theme.ring} ${theme.bg} p-[clamp(6px,1.2vw,14px)] shadow-[0_8px_0_rgba(43,45,66,0.08)]`}
      aria-label={`${player.name}'s answer pad`}
    >
      {/* header */}
      <div className="flex items-center gap-2 short:hidden">
        <div className="h-[clamp(30px,5vh,46px)] w-[clamp(26px,4.2vh,40px)] shrink-0">
          <Character id={player.character} mood={mood} className="h-full w-full" />
        </div>
        <div className="min-w-0 flex-1">
          <div className={`truncate text-[clamp(14px,2vw,20px)] font-bold leading-tight ${theme.text}`}>{player.name}</div>
          {practice ? (
            <div className="text-xs font-medium text-ink-soft">{correct} correct</div>
          ) : (
            <div className="flex gap-1" aria-label={`${pulls} of ${winSteps} pulls`}>
              {Array.from({ length: winSteps }, (_, i) => (
                <motion.span
                  key={i}
                  className={`block h-2.5 flex-1 rounded-full ${i < pulls ? (isP1 ? 'bg-p1' : 'bg-p2') : 'bg-white'}`}
                  animate={i === pulls - 1 ? { scale: [1, 1.5, 1] } : {}}
                />
              ))}
            </div>
          )}
        </div>
        {keyHint && <span className="hidden shrink-0 rounded-lg bg-white/70 px-2 py-0.5 text-[11px] font-medium text-ink-soft lg:inline">{keyHint}</span>}
      </div>

      {/* answer display */}
      <motion.div
        className={`relative flex h-[clamp(40px,7vh,68px)] short:h-[34px] items-center justify-center rounded-2xl border-4 bg-white text-[clamp(24px,4.5vh,44px)] font-bold tabular-nums ${
          attempt.status === 'correct' ? 'border-mint text-mint-dark' : attempt.status === 'wrong' ? 'border-grape/60 text-grape' : 'border-white text-ink'
        }`}
        animate={attempt.status === 'wrong' ? { x: [0, -8, 8, -5, 5, 0] } : attempt.status === 'correct' ? { scale: [1, 1.08, 1] } : {}}
        transition={{ duration: 0.4 }}
        aria-live="polite"
        data-testid={`display-${index}`}
      >
        {choices ? (
          attempt.status !== 'thinking' ? (
            <span dir="auto" className="truncate px-2 text-[clamp(16px,2.8vh,26px)]">{choices[(attempt.answer ?? 0) - 1]}</span>
          ) : (
            <span className="text-[clamp(16px,2.8vh,26px)] text-ink/30">Pick one!</span>
          )
        ) : attempt.status !== 'thinking' ? (
          attempt.answer
        ) : (
          entry || <span className="text-ink/20">?</span>
        )}
        {!choices && attempt.status === 'thinking' && active && entry && (
          <motion.span className="ml-0.5 inline-block h-[0.9em] w-1 rounded bg-ink/40" animate={{ opacity: [1, 0] }} transition={{ repeat: Infinity, duration: 0.8 }} />
        )}
      </motion.div>

      {/* keypad, or answer choices for word questions */}
      <div
        className={`relative grid min-h-0 flex-1 gap-[clamp(4px,0.8vh,8px)] ${choices ? 'grid-cols-1 grid-rows-4 sm:grid-cols-2 sm:grid-rows-2' : 'grid-cols-3 grid-rows-4'}`}
      >
        {choices ? (
          choices.map((c, i) => (
            <Key key={`${round}-${i}`} cls={`${theme.key} !text-[clamp(14px,2.4vh,22px)] px-2 leading-tight`} disabled={!active} onClick={() => props.onChoice?.(i + 1)} label={`Choice ${i + 1}: ${c}`}>
              <span className="flex items-center justify-center gap-2">
                <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-ink/10 text-xs">{i + 1}</span>
                <span dir="auto" className={`min-w-0 break-words ${isBig(c) ? 'text-[clamp(28px,6vh,52px)] leading-none' : ''}`}>{c}</span>
              </span>
            </Key>
          ))
        ) : (
        <>
        {digitKeys.map((d) => (
          <Key key={d} cls={theme.key} disabled={!active} onClick={() => props.onDigit(d)} label={d}>
            {d}
          </Key>
        ))}
        <Key cls={theme.key} disabled={!active || !entry} onClick={props.onDelete} label="Delete">
          <Delete className="mx-auto h-[45%] w-[45%] min-h-5 min-w-5" />
        </Key>
        <Key cls={theme.key} disabled={!active} onClick={() => props.onDigit('0')} label="0">
          0
        </Key>
        <Key cls={`${theme.go} text-white`} disabled={!active || !entry} onClick={props.onSubmit} label="Submit answer">
          <Check className="mx-auto h-[55%] w-[55%] min-h-6 min-w-6" strokeWidth={3.5} />
        </Key>
        </>
        )}

        <AnimatePresence>
          {banner && (
            <motion.div
              key={banner.text}
              className="absolute inset-0 z-10 grid place-items-center rounded-2xl bg-white/50 backdrop-blur-[2px]"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <motion.div
                className={`mx-2 flex flex-col items-center gap-1 rounded-2xl px-4 py-3 text-center shadow-lg ${banner.cls}`}
                initial={{ scale: 0.5, rotate: -6 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: 'spring', stiffness: 400, damping: 14 }}
              >
                <span className="text-[clamp(26px,5vh,44px)] leading-none">{banner.emoji}</span>
                <span className="text-[clamp(14px,2.2vh,20px)] font-bold leading-tight">{banner.text}</span>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}

function Key({ children, onClick, disabled, cls, label }: { children: ReactNode; onClick: () => void; disabled: boolean; cls: string; label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onPointerDown={(e) => {
        // Pointer-down feels snappier for racing; prevent the follow-up click from double-firing.
        e.preventDefault();
        if (!disabled) onClick();
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          e.stopPropagation();
          if (!disabled) onClick();
        }
      }}
      className={`btn-3d min-h-[34px] short:min-h-[24px] rounded-xl border-2 text-[clamp(18px,3.4vh,32px)] font-bold ${cls}`}
    >
      {children}
    </button>
  );
}

export { MAX_DIGITS };
