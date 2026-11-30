import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
import { BookOpen, Settings as SettingsIcon, Shuffle, Timer, Trophy, Users } from 'lucide-react';
import { useState } from 'react';
import { CHARACTER_IDS, CHARACTERS, Character } from '../components/Character';
import { Button, Card, Modal } from '../components/ui';
import type { Settings } from '../engine/storage';
import type { Difficulty, LangFocus, Mode, OpChoice, Subject } from '../engine/types';
import { DIFFICULTY_LABEL, subjectOf } from '../engine/types';

interface Props {
  settings: Settings;
  onChange: (s: Settings) => void;
  onPlay: (mode: Mode, practicePlayer?: number) => void;
  onOpenSettings: () => void;
  onOpenProgress: () => void;
}

const OPS: { id: OpChoice; symbol: string; label: string; cls: string }[] = [
  { id: 'add', symbol: '+', label: 'Add', cls: 'bg-mint border-mint-dark' },
  { id: 'sub', symbol: '−', label: 'Subtract', cls: 'bg-berry border-berry-dark' },
  { id: 'mul', symbol: '×', label: 'Multiply', cls: 'bg-grape border-grape-dark' },
  { id: 'div', symbol: '÷', label: 'Divide', cls: 'bg-p2 border-p2-dark' },
  { id: 'mixed', symbol: '?', label: 'Mixed', cls: 'bg-p1 border-p1-dark' },
];

const SUBJECTS: { id: Subject; icon: string; label: string; sub: string; cls: string }[] = [
  { id: 'math', icon: '🔢', label: 'Math', sub: '+ − × ÷', cls: 'bg-sun border-sun-dark text-ink' },
  { id: 'english', icon: '📚', label: 'English', sub: 'Words & spelling', cls: 'bg-p1 border-p1-dark text-white' },
  { id: 'somali', icon: '🇸🇴', label: 'Somali', sub: 'Af-Soomaali', cls: 'bg-p2 border-p2-dark text-white' },
  { id: 'arabic', icon: '🌙', label: 'Arabic', sub: 'العربية', cls: 'bg-mint border-mint-dark text-white' },
];

const FOCUS: { id: LangFocus; icon: string; label: string; sub: string }[] = [
  { id: 'letters', icon: '🔤', label: 'ABC', sub: 'Alphabet' },
  { id: 'words', icon: '💬', label: 'Words', sub: 'Vocabulary' },
  { id: 'both', icon: '🎲', label: 'Both', sub: 'Mix it up' },
];

const DIFFS: { id: Difficulty; stars: number; example: Record<OpChoice, string> }[] = [
  {
    id: 'beginner',
    stars: 1,
    example: { add: '5 + 3', sub: '8 − 3', mul: '2 × 3', div: '12 ÷ 3', mixed: '5 + 3', english: 'big ↔ small', somali: 'lion = libaax', arabic: 'ب = bāʾ' },
  },
  {
    id: 'intermediate',
    stars: 2,
    example: { add: '25 + 17', sub: '45 − 19', mul: '7 × 8', div: '72 ÷ 8', mixed: '7 × 8', english: 'go → went', somali: 'hooyo = ?', arabic: 'كتاب = ?' },
  },
  {
    id: 'advanced',
    stars: 3,
    example: { add: '145 + 278', sub: '325 − 178', mul: '24 × 15', div: '144 ÷ 12', mixed: '24 × 15', english: 'happy = joyful', somali: 'Isniin = ?', arabic: 'الجمعة = ?' },
  },
];

export function HomeScreen({ settings, onChange, onPlay, onOpenSettings, onOpenProgress }: Props) {
  const [pickPractice, setPickPractice] = useState(false);
  const set = (patch: Partial<Settings>) => onChange({ ...settings, ...patch });
  const subject = subjectOf(settings.operation);
  const pickSubject = (id: Subject) => {
    if (id === subject) return;
    set({ operation: id === 'math' ? 'add' : id });
  };
  const setPlayer = (i: number, patch: Partial<Settings['players'][number]>) =>
    set({ players: settings.players.map((p, j) => (j === i ? { ...p, ...patch } : p)) });

  return (
    <div className="mx-auto flex min-h-dvh max-w-5xl flex-col gap-4 px-3 pb-8 pt-[max(12px,env(safe-area-inset-top))] sm:px-6">
      <header className="flex items-center justify-between">
        <Button tone="white" className="flex h-12 items-center gap-2 px-4" onClick={onOpenProgress}>
          <Trophy className="h-5 w-5 text-sun-dark" /> <span className="hidden sm:inline">My Progress</span>
        </Button>
        <Button tone="white" className="grid h-12 w-12 place-items-center" onClick={onOpenSettings} aria-label="Settings">
          <SettingsIcon className="h-6 w-6" />
        </Button>
      </header>

      <Logo players={settings.players} />

      {/* main play buttons */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <motion.div className="col-span-2 sm:col-span-2" whileHover={{ scale: 1.02 }}>
          <Button tone="sun" className="flex h-full min-h-24 w-full items-center justify-center gap-3 px-4 py-4 text-[clamp(26px,4vw,38px)]" onClick={() => onPlay('pvp')}>
            <Users className="h-9 w-9" strokeWidth={2.5} /> Play!
          </Button>
        </motion.div>
        <ModeButton tone="mint" icon={<BookOpen className="h-7 w-7" />} title="Practice" sub="Just me" onClick={() => setPickPractice(true)} />
        <ModeButton tone="berry" icon={<Timer className="h-7 w-7" />} title="Challenge" sub={`${settings.challengeSeconds}s race`} onClick={() => onPlay('challenge')} />
        <ModeButton
          tone="grape"
          icon={<Shuffle className="h-7 w-7" />}
          title="Mixed"
          sub="All four!"
          className="col-span-2 sm:col-span-4 sm:hidden"
          onClick={() => onPlay('mixed')}
        />
      </div>
      <Button tone="grape" className="hidden items-center justify-center gap-3 py-3 text-2xl sm:flex" onClick={() => onPlay('mixed')}>
        <Shuffle className="h-7 w-7" /> Mixed Mode — surprise maths from all four!
      </Button>

      <div className="grid gap-4 lg:grid-cols-[1.3fr_1fr]">
        {/* operation + difficulty */}
        <Card className="flex flex-col gap-4 p-4 sm:p-5">
          <div>
            <h2 className="mb-2 text-xl font-bold">1. Pick your subject</h2>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" role="radiogroup" aria-label="Subject">
              {SUBJECTS.map((sj) => {
                const on = subject === sj.id;
                return (
                  <button
                    key={sj.id}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => pickSubject(sj.id)}
                    className={`btn-3d flex flex-col items-center rounded-2xl border-2 py-2 transition ${sj.cls} ${
                      on ? 'ring-4 ring-ink ring-offset-2' : 'opacity-70'
                    }`}
                  >
                    <span className="text-[clamp(24px,4.5vw,34px)] leading-none">{sj.icon}</span>
                    <span className="text-base font-bold sm:text-lg">{sj.label}</span>
                    <span className="text-[11px] font-semibold opacity-90 sm:text-xs">{sj.sub}</span>
                  </button>
                );
              })}
            </div>
          </div>
          {subject === 'math' && (
          <div>
            <h2 className="mb-2 text-lg font-bold">Which maths?</h2>
            <div className="grid grid-cols-5 gap-2" role="radiogroup" aria-label="Operation">
              {OPS.map((op) => {
                const on = settings.operation === op.id;
                return (
                  <button
                    key={op.id}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => set({ operation: op.id })}
                    className={`btn-3d flex flex-col items-center rounded-2xl border-2 py-2 text-white transition ${op.cls} ${
                      on ? 'ring-4 ring-ink ring-offset-2' : 'opacity-70'
                    }`}
                  >
                    <span className="text-[clamp(26px,5vw,40px)] font-bold leading-none">{op.symbol}</span>
                    <span className="text-[11px] font-semibold sm:text-sm">{op.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
          )}
          {subject !== 'math' && (
            <div>
              <h2 className="mb-2 text-lg font-bold">What to learn?</h2>
              <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="What to learn">
                {FOCUS.map((f) => {
                  const on = settings.langFocus === f.id;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      onClick={() => set({ langFocus: f.id })}
                      className={`btn-3d flex flex-col items-center rounded-2xl border-2 py-2 ${
                        on ? 'border-grape-dark bg-grape text-white ring-4 ring-ink ring-offset-2' : 'border-[#c9d3e6] bg-white'
                      }`}
                    >
                      <span className="text-[clamp(22px,4vw,30px)] leading-none">{f.icon}</span>
                      <span className="text-base font-bold sm:text-lg">{f.label}</span>
                      <span className="text-[11px] font-semibold opacity-80 sm:text-xs">{f.sub}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
          <div>
            <h2 className="mb-2 text-xl font-bold">2. How tricky?</h2>
            <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Difficulty">
              {DIFFS.map((d) => {
                const on = settings.difficulty === d.id;
                return (
                  <button
                    key={d.id}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => set({ difficulty: d.id })}
                    className={`btn-3d flex flex-col items-center gap-0.5 rounded-2xl border-2 px-1 py-2 ${
                      on ? 'border-sun-dark bg-sun ring-4 ring-ink ring-offset-2' : 'border-[#c9d3e6] bg-white'
                    }`}
                  >
                    <span className="text-sm sm:text-lg">{'⭐'.repeat(d.stars)}</span>
                    <span className="text-sm font-bold sm:text-base">{DIFFICULTY_LABEL[d.id]}</span>
                    <span dir="auto" className="text-xs text-ink-soft tabular-nums">{d.example[settings.operation]}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </Card>

        {/* players */}
        <Card className="p-4 sm:p-5">
          <h2 className="mb-2 text-xl font-bold">3. Who’s playing?</h2>
          <div className="grid grid-cols-2 gap-3">
            {settings.players.map((pl, i) => (
              <div key={i} className={`flex flex-col items-center gap-2 rounded-2xl border-4 p-2 ${i === 0 ? 'border-p1 bg-p1-light' : 'border-p2 bg-p2-light'}`}>
                <button
                  type="button"
                  className="h-20 w-[70px]"
                  onClick={() => {
                    const idx = CHARACTER_IDS.indexOf(pl.character);
                    setPlayer(i, { character: CHARACTER_IDS[(idx + 1) % CHARACTER_IDS.length] });
                  }}
                  aria-label={`Change ${pl.name}'s character (now ${CHARACTERS[pl.character].name})`}
                >
                  <Character id={pl.character} mood="cheer" className="h-full w-full" />
                </button>
                <div className="flex gap-1">
                  {CHARACTER_IDS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      aria-label={CHARACTERS[c].name}
                      onClick={() => setPlayer(i, { character: c })}
                      className={`h-6 w-6 rounded-full border-2 ${pl.character === c ? 'border-ink scale-110' : 'border-white'}`}
                      style={{ background: CHARACTERS[c].palette.body }}
                    />
                  ))}
                </div>
                <input
                  value={pl.name}
                  maxLength={14}
                  onChange={(e) => setPlayer(i, { name: e.target.value })}
                  onBlur={(e) => !e.target.value.trim() && setPlayer(i, { name: `Player ${i + 1}` })}
                  className={`w-full rounded-xl border-2 bg-white px-2 py-1.5 text-center text-lg font-bold outline-none ${
                    i === 0 ? 'border-p1 text-p1-dark' : 'border-p2 text-p2-dark'
                  }`}
                  aria-label={`Player ${i + 1} name`}
                />
              </div>
            ))}
          </div>
        </Card>
      </div>

      <p className="text-center text-sm font-medium text-ink/70">
        First to answer correctly pulls the rope. Pull it all the way to your side to win!
      </p>

      <Modal open={pickPractice} onClose={() => setPickPractice(false)} title="Who’s practising?">
        <div className="grid grid-cols-2 gap-3">
          {settings.players.map((pl, i) => (
            <Button
              key={i}
              tone={i === 0 ? 'p1' : 'p2'}
              className="flex flex-col items-center gap-2 py-4 text-xl"
              onClick={() => {
                setPickPractice(false);
                onPlay('practice', i);
              }}
            >
              <div className="h-20 w-16">
                <Character id={pl.character} mood="happy" className="h-full w-full" />
              </div>
              {pl.name}
            </Button>
          ))}
        </div>
        <p className="mt-3 text-center text-sm text-ink-soft">
          {settings.practiceLength} questions, no rush. You’ll see how to solve any tricky ones!
        </p>
      </Modal>
    </div>
  );
}

function ModeButton({
  tone,
  icon,
  title,
  sub,
  onClick,
  className = '',
}: {
  tone: 'mint' | 'berry' | 'grape';
  icon: ReactNode;
  title: string;
  sub: string;
  onClick: () => void;
  className?: string;
}) {
  return (
    <Button tone={tone} className={`flex flex-col items-center justify-center gap-1 px-2 py-3 ${className}`} onClick={onClick}>
      {icon}
      <span className="text-xl font-bold sm:text-2xl">{title}</span>
      <span className="text-xs font-medium opacity-90 sm:text-sm">{sub}</span>
    </Button>
  );
}

function Logo({ players }: { players: Settings['players'] }) {
  return (
    <div className="relative flex flex-col items-center py-2">
      <div className="relative flex w-full max-w-xl items-end justify-between px-2">
        <motion.div className="h-[clamp(70px,14vw,120px)] w-[clamp(60px,12vw,103px)]" animate={{ x: [0, -6, 0] }} transition={{ repeat: Infinity, duration: 1.6 }}>
          <Character id={players[0].character} mood="pull" facing="right" holdingRope className="h-full w-full" />
        </motion.div>
        <motion.div className="absolute inset-x-[16%] bottom-[34%] h-3 rounded-full border-2 border-rope-dark rope-texture" animate={{ x: [0, -6, 0, 6, 0] }} transition={{ repeat: Infinity, duration: 3.2 }}>
          <div className="absolute left-1/2 top-1 h-7 w-5 -translate-x-1/2 border-2 border-ink bg-berry [clip-path:polygon(0_0,100%_0,100%_100%,50%_78%,0_100%)]" />
        </motion.div>
        <motion.div className="h-[clamp(70px,14vw,120px)] w-[clamp(60px,12vw,103px)]" animate={{ x: [0, 6, 0] }} transition={{ repeat: Infinity, duration: 1.6, delay: 0.8 }}>
          <Character id={players[1].character} mood="pull" facing="left" holdingRope className="h-full w-full" />
        </motion.div>
      </div>
      <motion.h1
        className="text-outline -mt-1 text-center text-[clamp(40px,8vw,80px)] font-bold leading-[0.95] tracking-tight"
        initial={{ scale: 0.6, rotate: -4 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ type: 'spring', stiffness: 260, damping: 12 }}
      >
        <span className="text-p1">Math</span> <span className="text-sun">Tug</span>
        <span className="text-white">-of-</span>
        <span className="text-p2">War</span>
      </motion.h1>
      <p className="mt-1 text-center text-[clamp(15px,2vw,20px)] font-semibold text-ink/80">Maths, English, Somali & Arabic. Answer first. Pull the rope! 🧠</p>
    </div>
  );
}
