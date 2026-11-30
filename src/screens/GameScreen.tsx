import { AnimatePresence, motion } from 'framer-motion';
import { Home, Pause, Play, RotateCcw, Timer, Volume2, VolumeX } from 'lucide-react';
import { useCallback, useEffect, useLayoutEffect, useMemo, useReducer, useRef, useState } from 'react';
import { setMusic } from '../audio/music';
import { play } from '../audio/sound';
import { Character, type Mood } from '../components/Character';
import { CORRECT_CHEERS, MAX_DIGITS, PlayerPanel, TRY_CHEERS, cheer } from '../components/PlayerPanel';
import { Explanation, Picture, QuestionCard } from '../components/QuestionCard';
import { TugArena } from '../components/TugArena';
import { Button } from '../components/ui';
import { createGame, createReducer, isPractice, pullFor } from '../engine/game';
import { answerLabel } from '../engine/questions';
import type { GameConfig, GameState } from '../engine/types';
import { DIFFICULTY_LABEL, OP_LABEL, isLanguage } from '../engine/types';

const MODE_LABEL = { pvp: 'Player vs Player', practice: 'Practice', challenge: 'Challenge', mixed: 'Mixed Mode' } as const;

interface Props {
  config: GameConfig;
  showExplanations: boolean;
  soundOn: boolean;
  onToggleSound: () => void;
  onFinish: (state: GameState) => void;
  onQuit: () => void;
  onRestart: () => void;
}

export function GameScreen({ config, showExplanations, soundOn, onToggleSound, onFinish, onQuit, onRestart }: Props) {
  const reducer = useMemo(() => createReducer(), []);
  const [state, dispatch] = useReducer(reducer, config, (c) => createGame(c));
  const practice = isPractice(config);
  const stateRef = useRef(state);
  useLayoutEffect(() => {
    stateRef.current = state;
  });

  // ---- answer entry (kept per round, so it resets automatically) ----
  const blank = useMemo(() => config.players.map(() => ''), [config.players]);
  const [entryState, setEntryState] = useState({ round: state.round, values: blank });
  const entries = entryState.round === state.round ? entryState.values : blank;
  // The ref is updated synchronously on every keypress, so a lightning-fast
  // "type then Enter" never submits a stale value before React re-renders.
  const entriesRef = useRef(entryState);

  const editEntry = useCallback(
    (player: number, fn: (v: string) => string) => {
      const s = stateRef.current;
      if (s.status !== 'playing' || s.attempts[player]?.status !== 'thinking') return;
      const prev = entriesRef.current;
      const values = prev.round === s.round ? [...prev.values] : [...blank];
      values[player] = fn(values[player]);
      entriesRef.current = { round: s.round, values };
      setEntryState(entriesRef.current);
    },
    [blank],
  );
  const typeDigit = useCallback(
    (player: number, d: string) => {
      play('tap');
      editEntry(player, (v) => (v === '0' ? d : (v + d).slice(0, MAX_DIGITS)));
    },
    [editEntry],
  );
  // Word questions: one tap (or number key) picks a choice and submits it straight away.
  const choose = useCallback((player: number, n: number) => {
    const s = stateRef.current;
    const count = s.question.choices?.length ?? 0;
    if (n < 1 || n > count) return;
    play('tap');
    dispatch({ type: 'SUBMIT', player, value: n, round: s.round });
  }, []);
  const deleteDigit = useCallback((player: number) => editEntry(player, (v) => v.slice(0, -1)), [editEntry]);
  const submit = useCallback((player: number) => {
    const s = stateRef.current;
    const cur = entriesRef.current;
    const value = cur.round === s.round ? cur.values[player] : '';
    if (!value) return;
    dispatch({ type: 'SUBMIT', player, value: Number(value), round: s.round });
  }, []);

  // ---- 3-2-1 countdown ----
  const [count, setCount] = useState<number | null>(3);
  useEffect(() => {
    if (count === null) return;
    play(count > 0 ? 'count' : 'go');
    const t = setTimeout(() => {
      if (count > 0) setCount(count - 1);
      else {
        setCount(null);
        dispatch({ type: 'START' });
      }
    }, count > 0 ? 750 : 550);
    return () => clearTimeout(t);
  }, [count]);

  // ---- clock: one TICK every 100ms while playing ----
  useEffect(() => {
    if (state.status !== 'playing') return;
    let last = performance.now();
    const id = setInterval(() => {
      const now = performance.now();
      dispatch({ type: 'TICK', dt: now - last });
      last = now;
    }, 100);
    return () => clearInterval(id);
  }, [state.status]);

  // Auto-pause when the tab is hidden so nobody loses a round to a phone call.
  useEffect(() => {
    const onVis = () => {
      if (document.hidden) dispatch({ type: 'PAUSE' });
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  // ---- sounds on state transitions ----
  const prev = useRef(state);
  useEffect(() => {
    const p = prev.current;
    prev.current = state;
    if (p === state) return;
    state.attempts.forEach((a, i) => {
      if (p.attempts[i]?.status === 'thinking' && p.round === state.round) {
        if (a.status === 'correct') play('correct');
        if (a.status === 'wrong') play('wrong');
      }
    });
    if (p.rope !== state.rope) setTimeout(() => play('pull'), 120);
    if (p.status === 'playing' && state.status !== 'playing' && state.roundEndReason === 'timeout') play('timeout');
    if (p.status !== 'finished' && state.status === 'finished') {
      setMusic(null); // hush the match tune so the win fanfare shines
      setTimeout(() => play('win'), 700);
    }
    const secs = state.roundMsLeft === null ? null : Math.ceil(state.roundMsLeft / 1000);
    const prevSecs = p.roundMsLeft === null ? null : Math.ceil(p.roundMsLeft / 1000);
    if (state.status === 'playing' && secs !== null && prevSecs !== null && secs < prevSecs && secs <= 5 && secs > 0) play('tick');
  }, [state]);

  // ---- round flow ----
  const cleanWin =
    state.status === 'roundOver' && state.roundEndReason === 'correct' && state.attempts.every((a) => a.status !== 'wrong');
  const showSummary = state.status === 'roundOver' && !cleanWin;

  const next = useCallback(() => dispatch({ type: 'NEXT_ROUND' }), []);
  useEffect(() => {
    if (!cleanWin) return;
    const t = setTimeout(next, practice ? 1300 : 1700);
    return () => clearTimeout(t);
  }, [cleanWin, next, practice, state.round]);

  const onFinishRef = useRef(onFinish);
  useLayoutEffect(() => {
    onFinishRef.current = onFinish;
  });
  useEffect(() => {
    if (state.status !== 'finished') return;
    const t = setTimeout(() => onFinishRef.current(stateRef.current), practice ? 1600 : 2800);
    return () => clearTimeout(t);
  }, [state.status, practice]);

  const togglePause = useCallback(() => {
    const s = stateRef.current.status;
    if (s === 'playing') dispatch({ type: 'PAUSE' });
    else if (s === 'paused') dispatch({ type: 'RESUME' });
  }, []);

  // ---- physical keyboard: P1 = number row + Backspace/Enter, P2 = numpad ----
  const showSummaryRef = useRef(showSummary);
  useLayoutEffect(() => {
    showSummaryRef.current = showSummary;
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.target instanceof HTMLInputElement) return;
      const code = e.code;
      if (code === 'Escape') {
        togglePause();
        return;
      }
      if (showSummaryRef.current && (code === 'Enter' || code === 'NumpadEnter' || code === 'Space')) {
        e.preventDefault();
        next();
        return;
      }
      const p2 = practice ? 0 : 1;
      let m: RegExpMatchArray | null;
      const choicesOn = !!stateRef.current.question.choices;
      const press = (player: number, d: string) => {
        if (choicesOn) choose(player, Number(d));
        else typeDigit(player, d);
      };
      if ((m = code.match(/^Digit(\d)$/))) press(0, m[1]);
      else if ((m = code.match(/^Numpad(\d)$/))) press(p2, m[1]);
      else if (code === 'Backspace') deleteDigit(0);
      else if (code === 'NumpadDecimal' || code === 'NumpadSubtract' || code === 'Delete') deleteDigit(p2);
      else if (code === 'Enter') submit(0);
      else if (code === 'NumpadEnter' || code === 'NumpadAdd') submit(p2);
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [practice, typeDigit, choose, deleteDigit, submit, next, togglePause]);

  // ---- derived view state ----
  const revealed = state.status === 'roundOver' || state.status === 'finished';
  const moods = config.players.map((_, i): Mood => {
    const a = state.attempts[i];
    if (revealed && state.roundWinner === i) return 'pull';
    if (a.status === 'correct') return 'happy';
    if (a.status === 'wrong') return 'think';
    return 'idle';
  });
  const lastPuller = revealed ? state.roundWinner : null;
  const pullKey = state.roundsWon.reduce((a, b) => a + b, 0);
  const roundTotal = config.roundSeconds ? config.roundSeconds * 1000 : null;

  return (
    <div className="mx-auto flex h-dvh max-w-6xl flex-col gap-[clamp(6px,1.2vh,14px)] px-2 pb-2 pt-[max(8px,env(safe-area-inset-top))] sm:px-4">
      {/* top bar */}
      <header className="flex shrink-0 items-center gap-2">
        <Button tone="white" className="grid h-11 w-11 place-items-center" onClick={togglePause} aria-label="Pause">
          <Pause className="h-5 w-5" />
        </Button>
        <div className="min-w-0 flex-1 text-center">
          <div className="truncate text-[clamp(14px,2.4vw,20px)] font-bold text-ink">{MODE_LABEL[config.mode]}</div>
          <div className="truncate text-xs font-medium text-ink-soft sm:text-sm short:hidden">
            {OP_LABEL[config.operation]}
            {isLanguage(config.operation) && config.focus === 'letters' && ' ABC'}
            {isLanguage(config.operation) && config.focus === 'words' && ' Words'} · {DIFFICULTY_LABEL[config.difficulty]}
            {practice && ` · Question ${Math.min(state.round, config.practiceLength)} of ${config.practiceLength}`}
          </div>
        </div>
        {state.matchMsLeft !== null && (
          <div
            className={`flex h-11 items-center gap-1 rounded-2xl border-2 px-3 font-bold tabular-nums ${
              state.matchMsLeft <= 10_000 ? 'border-berry-dark bg-berry text-white' : 'border-sun-dark bg-sun text-ink'
            }`}
            aria-label="Match time left"
          >
            <Timer className="h-5 w-5" />
            {formatClock(state.matchMsLeft)}
          </div>
        )}
        <Button tone="white" className="grid h-11 w-11 place-items-center" onClick={onToggleSound} aria-label={soundOn ? 'Mute sound' : 'Turn sound on'}>
          {soundOn ? <Volume2 className="h-5 w-5" /> : <VolumeX className="h-5 w-5" />}
        </Button>
      </header>

      <div className="shrink-0 pt-3 short:-mt-12 short:pt-1">
        <QuestionCard question={state.question} round={state.round} roundMsLeft={state.roundMsLeft} roundTotalMs={roundTotal} revealed={revealed} />
      </div>

      <div className="h-[clamp(130px,min(26vh,44vw),270px)] shrink-0 short:h-[88px] short:min-h-0">
        {practice ? (
          <PracticeTrack state={state} mood={moods[0]} />
        ) : (
          <TugArena
            rope={state.rope}
            winSteps={config.winSteps}
            players={config.players}
            moods={[moods[0], moods[1]]}
            pullKey={pullKey}
            lastPuller={lastPuller}
            winner={state.status === 'finished' ? state.winner : null}
          />
        )}
      </div>

      <div className={`grid min-h-0 flex-1 gap-[clamp(6px,1.2vw,16px)] ${practice ? 'mx-auto w-full max-w-md grid-cols-1' : 'grid-cols-2'} max-h-[470px]`}>
        {config.players.map((pl, i) => (
          <PlayerPanel
            key={i}
            index={i}
            player={pl}
            entry={entries[i]}
            attempt={state.attempts[i]}
            active={state.status === 'playing' && state.attempts[i].status === 'thinking'}
            beaten={revealed && state.roundWinner !== null && state.roundWinner !== i && state.attempts[i].status === 'thinking'}
            pulls={pullFor(state, i)}
            winSteps={config.winSteps}
            correct={state.stats[i].correct}
            round={state.round}
            practice={practice}
            keyHint={
              state.question.choices
                ? practice || i === 0
                  ? 'Keys: 1–4'
                  : 'Numpad 1–4'
                : practice || i === 0
                  ? 'Keys: 0–9 · Enter'
                  : 'Numpad · Enter'
            }
            mood={moods[i]}
            choices={state.question.choices}
            onChoice={(n) => choose(i, n)}
            onDigit={(d) => typeDigit(i, d)}
            onDelete={() => deleteDigit(i)}
            onSubmit={() => submit(i)}
          />
        ))}
      </div>

      {/* between-rounds learning moment */}
      <AnimatePresence>
        {showSummary && (
          <RoundSummary key={state.round} state={state} startOpen={showExplanations} onNext={next} />
        )}
      </AnimatePresence>

      {/* countdown */}
      <AnimatePresence>
        {count !== null && (
          <motion.div className="fixed inset-0 z-40 grid place-items-center bg-ink/30" exit={{ opacity: 0 }}>
            <motion.div
              key={count}
              className="text-outline text-[clamp(90px,22vw,200px)] font-bold text-sun"
              initial={{ scale: 2.5, opacity: 0, rotate: -15 }}
              animate={{ scale: 1, opacity: 1, rotate: 0 }}
              transition={{ type: 'spring', stiffness: 300, damping: 15 }}
            >
              {count > 0 ? count : practice ? 'GO!' : 'PULL!'}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* pause */}
      <AnimatePresence>
        {state.status === 'paused' && (
          <motion.div className="fixed inset-0 z-50 grid place-items-center bg-ink/50 p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.div
              className="flex w-full max-w-xs flex-col items-center gap-3 rounded-[28px] border-4 border-white bg-[#fffaf0] p-6 text-center"
              initial={{ scale: 0.8 }}
              animate={{ scale: 1 }}
            >
              <div className="h-24 w-20">
                <Character id={config.players[0].character} mood="think" className="h-full w-full" />
              </div>
              <h2 className="text-3xl font-bold">Paused</h2>
              <p className="text-ink-soft">Take a breather! The clock is stopped.</p>
              <Button tone="mint" className="flex w-full items-center justify-center gap-2 py-3 text-xl" onClick={togglePause}>
                <Play className="h-6 w-6" /> Keep playing
              </Button>
              <Button tone="white" className="flex w-full items-center justify-center gap-2 py-2.5" onClick={onRestart}>
                <RotateCcw className="h-5 w-5" /> Start over
              </Button>
              <Button tone="white" className="flex w-full items-center justify-center gap-2 py-2.5" onClick={onQuit}>
                <Home className="h-5 w-5" /> Home
              </Button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function formatClock(ms: number) {
  const s = Math.ceil(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function RoundSummary({ state, startOpen, onNext }: { state: GameState; startOpen: boolean; onNext: () => void }) {
  const practice = state.config.players.length === 1;
  const { roundEndReason: reason, roundWinner, question } = state;
  const names = state.config.players.map((p) => p.name);
  let emoji = '🌟';
  let title = '';
  let sub = '';
  if (reason === 'timeout') {
    emoji = '⏰';
    title = 'Time’s up!';
    sub = 'Tricky one! Let’s learn it together.';
  } else if (reason === 'allWrong') {
    emoji = '🌱';
    title = practice ? cheer(TRY_CHEERS, state.round) : 'Great tries, both of you!';
    sub = 'Mistakes help our brains grow. Here’s how it works:';
  } else if (roundWinner !== null) {
    emoji = '🎉';
    title = `${names[roundWinner]}: ${cheer(CORRECT_CHEERS, state.round)}`;
    sub = 'Here’s how to solve it:';
  }
  const wrongAnswers = state.attempts
    .map((a, i) => (a.status === 'wrong' ? `${names[i]} said ${answerLabel(question, a.answer)}` : null))
    .filter(Boolean)
    .join(' · ');

  return (
    <motion.div
      className="fixed inset-x-0 bottom-0 z-30 flex justify-center p-3 sm:inset-0 sm:items-center sm:bg-ink/25"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <motion.div
        className="flex max-h-[88dvh] w-full max-w-lg flex-col items-center gap-3 overflow-y-auto rounded-[28px] border-4 border-white bg-[#fffaf0] p-5 pb-0 text-center shadow-2xl"
        initial={{ y: 80, scale: 0.9 }}
        animate={{ y: 0, scale: 1 }}
        exit={{ y: 80, scale: 0.9 }}
        transition={{ type: 'spring', stiffness: 360, damping: 24 }}
        role="dialog"
        aria-label="Round result"
      >
        <div className="text-[clamp(32px,6vh,48px)] leading-none">{emoji}</div>
        <h2 className="text-2xl font-bold leading-tight">{title}</h2>
        {question.choices ? (
          <div dir="auto" className="flex flex-col items-center rounded-2xl bg-white px-5 py-2 text-[clamp(18px,3.4vh,26px)] font-bold leading-snug shadow-inner">
            {question.picture && <Picture picture={question.picture} />}
            {question.text}
            <div className="text-mint-dark">✅ {answerLabel(question, question.answer)}</div>
          </div>
        ) : (
          <div className="rounded-2xl bg-white px-5 py-2 text-[clamp(26px,5vh,40px)] font-bold tabular-nums shadow-inner">
            {question.text} = <span className="text-mint-dark">{question.answer}</span>
          </div>
        )}
        {wrongAnswers && <p className="text-sm text-ink-soft">{wrongAnswers} — so close, keep practising!</p>}
        <p className="font-medium text-ink-soft">{sub}</p>
        <Explanation question={question} startOpen={startOpen} />
        <div className="sticky bottom-0 -mx-5 mt-1 w-[calc(100%+2.5rem)] bg-[#fffaf0] px-5 pb-5 pt-2">
          <Button tone="mint" className="w-full py-3 text-xl" onClick={onNext} autoFocus>
            Next question ➜
          </Button>
        </div>
      </motion.div>
    </motion.div>
  );
}

function PracticeTrack({ state, mood }: { state: GameState; mood: Mood }) {
  const total = state.config.practiceLength;
  const done = state.round - (state.status === 'playing' ? 1 : 0);
  const results = state.history.map((h) => (h[0] === 'correct' ? 'correct' : 'learned'));
  const progress = Math.min(1, done / total);
  return (
    <div className="relative h-full overflow-hidden rounded-[28px] border-4 border-white/80 bg-gradient-to-b from-[#c8f0ff] to-[#eafaff]">
      <div className="absolute inset-x-0 bottom-0 h-[30%] bg-grass" />
      <div className="absolute bottom-[9%] left-[6%] right-[6%] flex items-center justify-between">
        {Array.from({ length: total }, (_, i) => {
          const r = results[i];
          return (
            <motion.div
              key={i}
              className={`grid aspect-square w-[clamp(18px,5vw,40px)] place-items-center rounded-full border-4 text-[clamp(10px,2.6vw,22px)] ${
                r === 'correct' ? 'border-sun-dark bg-sun' : r === 'learned' ? 'border-grape bg-grape/30' : 'border-white bg-white/60'
              }`}
              animate={r ? { scale: [0.6, 1.3, 1] } : {}}
            >
              {r === 'correct' ? '⭐' : r === 'learned' ? '🌱' : ''}
            </motion.div>
          );
        })}
      </div>
      <motion.div
        className="absolute bottom-[26%] aspect-[120/140] h-[58%]"
        animate={{ left: `calc(${4 + progress * 82}% )` }}
        transition={{ type: 'spring', stiffness: 120, damping: 14 }}
      >
        <Character id={state.config.players[0].character} mood={mood === 'idle' ? 'cheer' : mood === 'pull' ? 'happy' : mood} className="h-full w-full" />
      </motion.div>
      <div className="absolute right-3 top-2 rounded-full bg-white/80 px-3 py-1 text-sm font-bold">
        ⭐ {state.stats[0].correct} · 🌱 {state.stats[0].wrong + state.stats[0].skipped}
      </div>
    </div>
  );
}
