import { generateQuestion, type Rng } from './questions';
import type { Attempt, GameConfig, GameState, PlayerStats, Topic } from './types';
import { TOPICS } from './types';

/**
 * Game engine for Math Tug-of-War.
 *
 * The reducer is pure (randomness is injected), so every rule is testable:
 *  - both players always see the same question;
 *  - each player gets exactly ONE answer per round (no duplicate submissions);
 *  - the first correct answer wins the round and ends it immediately, so two players
 *    can never win the same round;
 *  - answers arriving after the round ended (or for an old round) are ignored;
 *  - the rope moves one step toward the round winner; wrong answers never move it;
 *  - the game ends when the rope reaches a side, the match clock runs out
 *    (Challenge), or the practice set is complete.
 */

export type GameAction =
  | { type: 'START' }
  | { type: 'SUBMIT'; player: number; value: number; round: number }
  | { type: 'TICK'; dt: number }
  | { type: 'NEXT_ROUND' }
  | { type: 'PAUSE' }
  | { type: 'RESUME' };

const RECENT_LIMIT = 12;

export function emptyStats(): PlayerStats {
  const tally = () => ({ correct: 0, wrong: 0 });
  return {
    correct: 0,
    wrong: 0,
    skipped: 0,
    streak: 0,
    bestStreak: 0,
    fastestMs: null,
    byOp: Object.fromEntries(TOPICS.map((t) => [t, tally()])) as Record<Topic, { correct: number; wrong: number }>,
    advancedCorrect: 0,
  };
}

export function isPractice(config: GameConfig): boolean {
  return config.players.length === 1;
}

export function createGame(config: GameConfig, rng: Rng = Math.random): GameState {
  const question = generateQuestion(config.operation, config.difficulty, rng, [], config.focus);
  return {
    config,
    status: 'ready',
    round: 1,
    question,
    recent: [question.key],
    rope: 0,
    roundWinner: null,
    roundEndReason: null,
    attempts: config.players.map(() => ({ status: 'thinking' })),
    stats: config.players.map(() => emptyStats()),
    roundMsLeft: config.roundSeconds ? config.roundSeconds * 1000 : null,
    matchMsLeft: config.matchSeconds ? config.matchSeconds * 1000 : null,
    roundElapsedMs: 0,
    winner: null,
    roundsWon: config.players.map(() => 0),
    history: [],
  };
}

/** Rope steps a player has pulled toward their own side (0..winSteps). */
export function pullFor(state: GameState, player: number): number {
  return player === 0 ? Math.max(0, -state.rope) : Math.max(0, state.rope);
}

function updateStats(s: PlayerStats, correct: boolean, op: Topic, timeMs: number, advanced: boolean): PlayerStats {
  const byOp = { ...s.byOp, [op]: { ...s.byOp[op] } };
  if (correct) {
    byOp[op].correct++;
    const streak = s.streak + 1;
    return {
      ...s,
      byOp,
      correct: s.correct + 1,
      streak,
      bestStreak: Math.max(s.bestStreak, streak),
      fastestMs: s.fastestMs === null ? timeMs : Math.min(s.fastestMs, timeMs),
      advancedCorrect: s.advancedCorrect + (advanced ? 1 : 0),
    };
  }
  byOp[op].wrong++;
  return { ...s, byOp, wrong: s.wrong + 1, streak: 0 };
}

/** Decide the winner when the match clock runs out. */
function winnerByRope(state: GameState): number | 'draw' {
  if (state.rope < 0) return 0;
  if (state.rope > 0) return 1;
  const [a, b] = state.roundsWon;
  if (a > b) return 0;
  if (b > a) return 1;
  return 'draw';
}

function endRound(state: GameState, reason: 'correct' | 'allWrong' | 'timeout', winner: number | null): GameState {
  // Anyone who never answered this round gets a "skipped" (no streak penalty, no shame).
  const stats = state.stats.map((s, i) =>
    state.attempts[i].status === 'thinking' ? { ...s, skipped: s.skipped + 1 } : s,
  );
  const history = [...state.history, state.attempts.map((a) => a.status)];
  let next: GameState = { ...state, stats, history, status: 'roundOver', roundEndReason: reason, roundWinner: winner };

  if (isPractice(state.config)) {
    if (state.round >= state.config.practiceLength) next = { ...next, status: 'finished', winner: 0 };
    return next;
  }

  if (winner !== null) {
    const rope = state.rope + (winner === 0 ? -1 : 1);
    const roundsWon = state.roundsWon.map((w, i) => (i === winner ? w + 1 : w));
    next = { ...next, rope, roundsWon };
    if (Math.abs(rope) >= state.config.winSteps) {
      next = { ...next, status: 'finished', winner };
    }
  }
  if (next.status !== 'finished' && next.matchMsLeft !== null && next.matchMsLeft <= 0) {
    next = { ...next, status: 'finished', winner: winnerByRope(next) };
  }
  return next;
}

export function createReducer(rng: Rng = Math.random) {
  return function reducer(state: GameState, action: GameAction): GameState {
    switch (action.type) {
      case 'START':
        return state.status === 'ready' ? { ...state, status: 'playing' } : state;

      case 'PAUSE':
        return state.status === 'playing' ? { ...state, status: 'paused' } : state;

      case 'RESUME':
        return state.status === 'paused' ? { ...state, status: 'playing' } : state;

      case 'SUBMIT': {
        // Guards: round must be live, the answer must be for THIS round,
        // and each player may only answer once per round.
        if (state.status !== 'playing') return state;
        if (action.round !== state.round) return state;
        const { player } = action;
        if (player < 0 || player >= state.attempts.length) return state;
        if (state.attempts[player].status !== 'thinking') return state;
        if (!Number.isFinite(action.value)) return state;

        const correct = action.value === state.question.answer;
        const attempt: Attempt = { status: correct ? 'correct' : 'wrong', answer: action.value, timeMs: state.roundElapsedMs };
        const attempts = state.attempts.map((a, i) => (i === player ? attempt : a));
        const stats = state.stats.map((s, i) =>
          i === player
            ? updateStats(s, correct, state.question.op, state.roundElapsedMs, state.config.difficulty === 'advanced')
            : s,
        );
        const next = { ...state, attempts, stats };

        if (correct) return endRound(next, 'correct', player);
        if (attempts.every((a) => a.status === 'wrong')) return endRound(next, 'allWrong', null);
        return next;
      }

      case 'TICK': {
        if (state.status !== 'playing') return state;
        const dt = Math.max(0, action.dt);
        const roundMsLeft = state.roundMsLeft === null ? null : Math.max(0, state.roundMsLeft - dt);
        const matchMsLeft = state.matchMsLeft === null ? null : Math.max(0, state.matchMsLeft - dt);
        const next = { ...state, roundMsLeft, matchMsLeft, roundElapsedMs: state.roundElapsedMs + dt };
        if (matchMsLeft === 0) {
          // Time's up for the whole match: finish the round, then the game.
          return endRound(next, 'timeout', null);
        }
        if (roundMsLeft === 0) return endRound(next, 'timeout', null);
        return next;
      }

      case 'NEXT_ROUND': {
        if (state.status !== 'roundOver') return state;
        const question = generateQuestion(state.config.operation, state.config.difficulty, rng, state.recent, state.config.focus);
        return {
          ...state,
          status: 'playing',
          round: state.round + 1,
          question,
          recent: [...state.recent, question.key].slice(-RECENT_LIMIT),
          roundWinner: null,
          roundEndReason: null,
          attempts: state.attempts.map(() => ({ status: 'thinking' })),
          roundMsLeft: state.config.roundSeconds ? state.config.roundSeconds * 1000 : null,
          roundElapsedMs: 0,
        };
      }
    }
  };
}

export function accuracy(s: Pick<PlayerStats, 'correct' | 'wrong'>): number {
  const total = s.correct + s.wrong;
  return total === 0 ? 0 : Math.round((s.correct / total) * 100);
}
