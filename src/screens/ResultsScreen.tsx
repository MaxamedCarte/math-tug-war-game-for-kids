import { motion } from 'framer-motion';
import { Home, RotateCcw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { play } from '../audio/sound';
import { Character } from '../components/Character';
import { Button, Card, Confetti } from '../components/ui';
import { accuracy } from '../engine/game';
import type { GameRewards } from '../engine/rewards';
import type { GameState, Operation } from '../engine/types';
import { OPERATIONS, OP_SYMBOL } from '../engine/types';

interface Props {
  state: GameState;
  rewards: GameRewards[];
  onPlayAgain: () => void;
  onHome: () => void;
}

function encouragement(state: GameState, i: number): string {
  const s = state.stats[i];
  const acc = accuracy(s);
  const practice = state.config.players.length === 1;
  if (practice) {
    if (s.wrong === 0 && s.skipped === 0) return 'Perfect score! You are a maths superstar! 🌟';
    if (acc >= 80) return 'Amazing work! Your brain is getting super strong! 💪';
    if (acc >= 50) return 'Great job! Every question makes you better. Try again to beat your score!';
    return 'Well done for practising! Look at the tricky ones again and you’ll nail them next time. 🌱';
  }
  if (state.winner === i) {
    if (acc === 100) return 'Rope champion with zero mistakes. Incredible! 🏆';
    return 'Champion puller! Your speedy thinking won the match! 🏆';
  }
  if (state.winner === 'draw') return 'What a tie! You both pulled with all your brain-power! 🤝';
  if (s.correct === 0) return 'Brave effort! Every round you play, your brain learns something new. 🌱';
  return `You got ${s.correct} right — so close! Have a rematch and pull back! 💪`;
}

export function ResultsScreen({ state, rewards, onPlayAgain, onHome }: Props) {
  const practice = state.config.players.length === 1;
  const players = state.config.players;
  const winner = state.winner;
  const [burst, setBurst] = useState(0);

  useEffect(() => {
    const t1 = setTimeout(() => setBurst(1), 2200);
    const hasBadge = rewards.some((r) => r.newBadges.length > 0);
    const t2 = hasBadge ? setTimeout(() => play('badge'), 1300) : undefined;
    return () => {
      clearTimeout(t1);
      if (t2) clearTimeout(t2);
    };
  }, [rewards]);

  const title = practice
    ? 'Practice complete!'
    : winner === 'draw'
      ? 'It’s a tie!'
      : `${players[winner as number].name} wins!`;

  return (
    <div className="mx-auto flex min-h-dvh max-w-4xl flex-col items-center gap-4 px-3 pb-8 pt-[max(16px,env(safe-area-inset-top))]">
      <Confetti burstKey={0} />
      {burst > 0 && <Confetti burstKey={burst} count={50} />}

      <motion.h1
        className="text-outline mt-2 text-center text-[clamp(38px,8vw,72px)] font-bold leading-none text-sun"
        initial={{ scale: 0, rotate: -10 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ type: 'spring', stiffness: 260, damping: 10 }}
      >
        {title}
      </motion.h1>

      {/* podium */}
      <div className={`grid w-full gap-3 ${practice ? 'max-w-md grid-cols-1' : 'grid-cols-2'}`}>
        {players.map((pl, i) => {
          const s = state.stats[i];
          const r = rewards[i];
          const isWinner = practice || winner === i || winner === 'draw';
          const theme = i === 0 ? 'border-p1 bg-p1-light' : 'border-p2 bg-p2-light';
          return (
            <motion.div
              key={i}
              initial={{ y: 60, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.25 + i * 0.15, type: 'spring', stiffness: 200, damping: 18 }}
              className={`relative flex flex-col items-center gap-2 rounded-[28px] border-4 p-3 text-center sm:p-5 ${theme}`}
            >
              {isWinner && !practice && winner !== 'draw' && (
                <motion.div className="absolute -top-6 text-5xl" animate={{ rotate: [-10, 10, -10], y: [0, -6, 0] }} transition={{ repeat: Infinity, duration: 1.5 }}>
                  👑
                </motion.div>
              )}
              <div className="h-[clamp(90px,18vh,150px)] aspect-[120/140]">
                <Character id={pl.character} mood={isWinner ? 'happy' : 'cheer'} className="h-full w-full" />
              </div>
              <div className={`text-2xl font-bold ${i === 0 ? 'text-p1-dark' : 'text-p2-dark'}`}>{pl.name}</div>

              <div className="grid w-full grid-cols-3 gap-1.5 text-center">
                <Stat label={practice ? 'Correct' : 'Pulls'} value={practice ? `${s.correct}/${state.config.practiceLength}` : state.roundsWon[i]} />
                <Stat label="Accuracy" value={`${accuracy(s)}%`} />
                <Stat label="Best streak" value={`🔥${s.bestStreak}`} />
              </div>

              <OpBreakdown byOp={s.byOp} />

              <motion.div
                className="flex items-center gap-1 rounded-full bg-sun px-4 py-1 text-lg font-bold shadow"
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.9 + i * 0.2, type: 'spring', stiffness: 400, damping: 10 }}
              >
                +{r.stars} ⭐ <span className="text-sm font-semibold">(total {r.profile.stars})</span>
              </motion.div>

              <p className="text-[clamp(14px,2vw,17px)] font-medium leading-snug">{encouragement(state, i)}</p>

              {r.newBadges.length > 0 && (
                <div className="flex w-full flex-col gap-1.5">
                  <div className="text-sm font-bold uppercase tracking-wide text-grape">New badge{r.newBadges.length > 1 ? 's' : ''}!</div>
                  {r.newBadges.map((b, k) => (
                    <motion.div
                      key={b.id}
                      className="flex items-center gap-2 rounded-2xl border-2 border-grape/30 bg-white px-3 py-1.5 text-left"
                      initial={{ scale: 0, rotate: -20 }}
                      animate={{ scale: 1, rotate: 0 }}
                      transition={{ delay: 1.3 + k * 0.25, type: 'spring', stiffness: 300, damping: 12 }}
                    >
                      <span className="text-3xl">{b.emoji}</span>
                      <span className="leading-tight">
                        <span className="block font-bold">{b.name}</span>
                        <span className="block text-xs text-ink-soft">{b.description}</span>
                      </span>
                    </motion.div>
                  ))}
                </div>
              )}
            </motion.div>
          );
        })}
      </div>

      <Card className="w-full max-w-md px-4 py-3 text-center">
        <p className="font-semibold">
          {practice
            ? 'Practice every day and watch your stars grow!'
            : 'Learning is the real win — both of you got smarter today! 🧠'}
        </p>
      </Card>

      <div className="flex w-full max-w-md flex-col gap-3 sm:flex-row">
        <Button tone="mint" className="flex flex-1 items-center justify-center gap-2 py-4 text-2xl" onClick={onPlayAgain} autoFocus>
          <RotateCcw className="h-7 w-7" /> Play again
        </Button>
        <Button tone="white" className="flex flex-1 items-center justify-center gap-2 py-4 text-2xl" onClick={onHome}>
          <Home className="h-7 w-7" /> Home
        </Button>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-2xl bg-white/80 px-1 py-1.5">
      <div className="text-[clamp(18px,3vw,26px)] font-bold leading-none tabular-nums">{value}</div>
      <div className="mt-0.5 text-[11px] font-semibold uppercase tracking-wide text-ink-soft">{label}</div>
    </div>
  );
}

function OpBreakdown({ byOp }: { byOp: Record<Operation, { correct: number; wrong: number }> }) {
  const used = OPERATIONS.filter((op) => byOp[op].correct + byOp[op].wrong > 0);
  if (used.length < 2) return null;
  return (
    <div className="flex flex-wrap justify-center gap-1.5">
      {used.map((op) => (
        <span key={op} className="rounded-full bg-white/80 px-2 py-0.5 text-sm font-semibold tabular-nums">
          {OP_SYMBOL[op]} {byOp[op].correct}/{byOp[op].correct + byOp[op].wrong}
        </span>
      ))}
    </div>
  );
}
