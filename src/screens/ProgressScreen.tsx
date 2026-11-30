import { motion } from 'framer-motion';
import { ArrowLeft, Trash2, TrendingUp } from 'lucide-react';
import { useState } from 'react';
import { Button, Card, Modal } from '../components/ui';
import { accuracy } from '../engine/game';
import { BADGES, improvement, type Profile } from '../engine/rewards';
import type { ProfileMap } from '../engine/storage';
import { OP_LABEL, OP_SYMBOL, TOPICS } from '../engine/types';

const OP_BAR = { add: 'bg-mint', sub: 'bg-berry', mul: 'bg-grape', div: 'bg-p2', english: 'bg-p1', somali: 'bg-p2', arabic: 'bg-mint' } as const;

export function ProgressScreen({ profiles, onBack, onReset }: { profiles: ProfileMap; onBack: () => void; onReset: () => void }) {
  const list = Object.values(profiles).sort((a, b) => b.stars - a.stars);
  const [confirm, setConfirm] = useState(false);

  return (
    <div className="mx-auto flex min-h-dvh max-w-5xl flex-col gap-4 px-3 pb-10 pt-[max(12px,env(safe-area-inset-top))] sm:px-6">
      <header className="flex items-center gap-3">
        <Button tone="white" className="grid h-12 w-12 place-items-center" onClick={onBack} aria-label="Back">
          <ArrowLeft className="h-6 w-6" />
        </Button>
        <h1 className="text-outline flex-1 text-[clamp(30px,6vw,52px)] font-bold text-sun">My Progress</h1>
      </header>

      {list.length === 0 ? (
        <Card className="p-8 text-center">
          <div className="text-6xl">🌱</div>
          <p className="mt-3 text-xl font-bold">No games yet!</p>
          <p className="text-ink-soft">Play a match or a practice session and your stars and badges will show up here.</p>
        </Card>
      ) : (
        list.map((p, i) => <ProfileCard key={p.name + i} p={p} delay={i * 0.1} />)
      )}

      {list.length > 0 && (
        <button type="button" onClick={() => setConfirm(true)} className="mx-auto mt-4 flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold text-ink-soft hover:bg-white/60">
          <Trash2 className="h-4 w-4" /> Reset all progress
        </button>
      )}

      <Modal open={confirm} onClose={() => setConfirm(false)} title="Reset progress?">
        <p className="mb-4">This clears all stars, badges and history on this device. It can’t be undone.</p>
        <div className="flex gap-3">
          <Button tone="white" className="flex-1 py-3" onClick={() => setConfirm(false)}>
            Keep it
          </Button>
          <Button
            tone="berry"
            className="flex-1 py-3"
            onClick={() => {
              setConfirm(false);
              onReset();
            }}
          >
            Yes, reset
          </Button>
        </div>
      </Modal>
    </div>
  );
}

function ProfileCard({ p, delay }: { p: Profile; delay: number }) {
  const imp = improvement(p);
  const recent = p.sessions.slice(-12);
  return (
    <motion.div initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay }}>
      <Card className="flex flex-col gap-4 p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-3">
          <div className="grid h-14 w-14 place-items-center rounded-full bg-sun text-2xl font-bold">{p.name.slice(0, 1).toUpperCase()}</div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-2xl font-bold">{p.name}</div>
            <div className="text-sm text-ink-soft">
              {p.gamesPlayed} game{p.gamesPlayed === 1 ? '' : 's'} · {p.wins} win{p.wins === 1 ? '' : 's'}
            </div>
          </div>
          <div className="rounded-full bg-sun px-4 py-1.5 text-xl font-bold shadow">⭐ {p.stars}</div>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Tile label="Accuracy" value={`${accuracy(p)}%`} />
          <Tile label="Correct answers" value={p.correct} />
          <Tile label="Best streak" value={`🔥 ${p.bestStreak}`} />
          <Tile label="Fastest" value={p.fastestMs !== null ? `${(p.fastestMs / 1000).toFixed(1)}s` : '—'} />
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <h3 className="mb-2 font-bold">By subject</h3>
            <div className="space-y-2">
              {TOPICS.map((op) => {
                const t = p.byOp[op] ?? { correct: 0, wrong: 0 };
                const total = t.correct + t.wrong;
                const acc = accuracy(t);
                return (
                  <div key={op} className="flex items-center gap-2">
                    <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg text-lg font-bold text-white ${OP_BAR[op]}`}>{OP_SYMBOL[op]}</span>
                    <div className="flex-1">
                      <div className="flex justify-between text-sm">
                        <span className="font-semibold">{OP_LABEL[op]}</span>
                        <span className="tabular-nums text-ink-soft">{total ? `${t.correct}/${total} · ${acc}%` : 'not tried yet'}</span>
                      </div>
                      <div className="mt-0.5 h-2.5 overflow-hidden rounded-full bg-ink/10">
                        <motion.div className={`h-full rounded-full ${OP_BAR[op]}`} initial={{ width: 0 }} animate={{ width: `${acc}%` }} transition={{ delay: delay + 0.2, duration: 0.8 }} />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
          <div>
            <div className="mb-2 flex items-center justify-between gap-2">
              <h3 className="font-bold">Recent games</h3>
              {imp !== null && (
                <span className={`flex items-center gap-1 rounded-full px-2.5 py-0.5 text-sm font-bold ${imp > 0 ? 'bg-mint text-white' : 'bg-sky-light text-ink'}`}>
                  <TrendingUp className="h-4 w-4" />
                  {imp > 0 ? `${imp}% better!` : imp === 0 ? 'Steady!' : 'Keep practising!'}
                </span>
              )}
            </div>
            {recent.length === 0 ? (
              <p className="text-sm text-ink-soft">No games yet.</p>
            ) : (
              <div className="flex h-28 items-end gap-1.5 rounded-2xl bg-sky-light/60 p-2" aria-label="Accuracy in recent games">
                {recent.map((s, i) => (
                  <div key={i} className="flex h-full flex-1 flex-col items-center justify-end gap-1" title={`${s.accuracy}% · ${OP_LABEL[s.operation]}`}>
                    <motion.div
                      className={`w-full max-w-6 rounded-t-lg ${s.won ? 'bg-sun' : 'bg-p2'}`}
                      initial={{ height: 0 }}
                      animate={{ height: `${Math.max(6, s.accuracy)}%` }}
                      transition={{ delay: delay + i * 0.04, duration: 0.5 }}
                    />
                  </div>
                ))}
              </div>
            )}
            <p className="mt-1 text-xs text-ink-soft">Bar height = accuracy. Gold bars = matches won.</p>
          </div>
        </div>

        <div>
          <h3 className="mb-2 font-bold">
            Badges <span className="text-sm font-medium text-ink-soft">({p.badges.length}/{BADGES.length})</span>
          </h3>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-7">
            {BADGES.map((b) => {
              const has = p.badges.includes(b.id);
              return (
                <div
                  key={b.id}
                  title={b.description}
                  className={`flex flex-col items-center gap-0.5 rounded-2xl border-2 p-2 text-center ${has ? 'border-sun-dark bg-sun/30' : 'border-dashed border-ink/15 bg-white/50'}`}
                >
                  <span className={`text-3xl ${has ? '' : 'opacity-30 grayscale'}`}>{b.emoji}</span>
                  <span className="text-xs font-bold leading-tight">{b.name}</span>
                  {!has && <span className="text-[10px] leading-tight text-ink-soft">{b.description}</span>}
                </div>
              );
            })}
          </div>
        </div>
      </Card>
    </motion.div>
  );
}

function Tile({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-2xl bg-sky-light/60 px-3 py-2">
      <div className="text-2xl font-bold tabular-nums">{value}</div>
      <div className="text-xs font-semibold uppercase tracking-wide text-ink-soft">{label}</div>
    </div>
  );
}
