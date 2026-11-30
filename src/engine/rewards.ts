import { accuracy } from './game';
import type { GameState, Mode, OpChoice, Difficulty, PlayerStats, Topic } from './types';
import { LANGUAGES, OPERATIONS, TOPICS } from './types';

export interface BadgeDef {
  id: string;
  name: string;
  emoji: string;
  description: string;
}

export const BADGES: BadgeDef[] = [
  { id: 'first-pull', name: 'First Pull', emoji: '🪢', description: 'Answer your very first question correctly' },
  { id: 'champion', name: 'Rope Champion', emoji: '🏆', description: 'Win a tug-of-war match' },
  { id: 'hot-streak', name: 'Hot Streak', emoji: '🔥', description: 'Get 5 correct answers in a row' },
  { id: 'lightning', name: 'Lightning Brain', emoji: '⚡', description: 'Answer correctly in under 3 seconds' },
  { id: 'perfect-practice', name: 'Perfect Practice', emoji: '🌈', description: 'Finish a practice session with no mistakes' },
  { id: 'add-ace', name: 'Addition Ace', emoji: '➕', description: 'Solve 25 addition questions' },
  { id: 'sub-star', name: 'Subtraction Star', emoji: '➖', description: 'Solve 25 subtraction questions' },
  { id: 'mul-magic', name: 'Times Table Magic', emoji: '✖️', description: 'Solve 25 multiplication questions' },
  { id: 'div-hero', name: 'Division Hero', emoji: '➗', description: 'Solve 25 division questions' },
  { id: 'all-rounder', name: 'All-Rounder', emoji: '🎯', description: 'Get at least one of every operation right' },
  { id: 'english-explorer', name: 'English Explorer', emoji: '📚', description: 'Get 25 English questions right' },
  { id: 'somali-star', name: 'Somali Star', emoji: '🇸🇴', description: 'Get 25 Somali questions right' },
  { id: 'arabic-adventurer', name: 'Arabic Adventurer', emoji: '🌙', description: 'Get 25 Arabic questions right' },
  { id: 'language-champ', name: 'Language Champ', emoji: '🗣️', description: 'Get at least one English, Somali and Arabic question right' },
  { id: 'big-brain', name: 'Big Brain', emoji: '🧠', description: 'Solve 10 Advanced questions' },
  { id: 'never-give-up', name: 'Never Give Up', emoji: '💪', description: 'Play 5 games — practice makes progress!' },
  { id: 'number-ninja', name: 'Number Ninja', emoji: '🥷', description: 'Solve 100 questions in total' },
];

export interface SessionRecord {
  date: string;
  mode: Mode;
  operation: OpChoice;
  difficulty: Difficulty;
  correct: number;
  wrong: number;
  accuracy: number;
  won: boolean;
}

export interface Profile {
  name: string;
  stars: number;
  gamesPlayed: number;
  wins: number;
  correct: number;
  wrong: number;
  bestStreak: number;
  fastestMs: number | null;
  advancedCorrect: number;
  byOp: Record<Topic, { correct: number; wrong: number }>;
  badges: string[];
  /** Most recent sessions, newest last (capped). */
  sessions: SessionRecord[];
}

export const SESSION_LIMIT = 30;

export function emptyByOp(): Record<Topic, { correct: number; wrong: number }> {
  return Object.fromEntries(TOPICS.map((t) => [t, { correct: 0, wrong: 0 }])) as Record<Topic, { correct: number; wrong: number }>;
}

export function newProfile(name: string): Profile {
  return {
    name,
    stars: 0,
    gamesPlayed: 0,
    wins: 0,
    correct: 0,
    wrong: 0,
    bestStreak: 0,
    fastestMs: null,
    advancedCorrect: 0,
    byOp: emptyByOp(),
    badges: [],
    sessions: [],
  };
}

/**
 * Stars earned in one game. Effort is rewarded, not only winning:
 * 1 star per correct answer, +1 for playing, +3 for winning a match,
 * +2 for a perfect practice session.
 */
export function starsEarned(state: GameState, player: number): number {
  const s = state.stats[player];
  const practice = state.config.players.length === 1;
  let stars = s.correct + 1;
  if (!practice && state.winner === player) stars += 3;
  if (practice && s.wrong === 0 && s.correct > 0) stars += 2;
  return stars;
}

export interface GameRewards {
  stars: number;
  newBadges: BadgeDef[];
  profile: Profile;
}

/** Merge one finished game into a player's profile and work out any new badges. */
export function applyGame(profile: Profile, state: GameState, player: number, date = new Date()): GameRewards {
  const s: PlayerStats = state.stats[player];
  const practice = state.config.players.length === 1;
  const won = !practice && state.winner === player;
  const stars = starsEarned(state, player);

  const byOp = { ...emptyByOp(), ...profile.byOp };
  for (const op of TOPICS) {
    byOp[op] = { correct: byOp[op].correct + s.byOp[op].correct, wrong: byOp[op].wrong + s.byOp[op].wrong };
  }

  const session: SessionRecord = {
    date: date.toISOString(),
    mode: state.config.mode,
    operation: state.config.operation,
    difficulty: state.config.difficulty,
    correct: s.correct,
    wrong: s.wrong,
    accuracy: accuracy(s),
    won,
  };

  const updated: Profile = {
    ...profile,
    stars: profile.stars + stars,
    gamesPlayed: profile.gamesPlayed + 1,
    wins: profile.wins + (won ? 1 : 0),
    correct: profile.correct + s.correct,
    wrong: profile.wrong + s.wrong,
    bestStreak: Math.max(profile.bestStreak, s.bestStreak),
    fastestMs:
      s.fastestMs === null ? profile.fastestMs : profile.fastestMs === null ? s.fastestMs : Math.min(profile.fastestMs, s.fastestMs),
    advancedCorrect: profile.advancedCorrect + s.advancedCorrect,
    byOp,
    sessions: [...profile.sessions, session].slice(-SESSION_LIMIT),
  };

  const earned = new Set(profile.badges);
  const check = (id: string, cond: boolean) => {
    if (cond && !earned.has(id)) earned.add(id);
  };
  check('first-pull', updated.correct >= 1);
  check('champion', updated.wins >= 1);
  check('hot-streak', updated.bestStreak >= 5);
  check('lightning', updated.fastestMs !== null && updated.fastestMs < 3000);
  check('perfect-practice', practice && s.wrong === 0 && s.correct >= state.config.practiceLength);
  check('add-ace', byOp.add.correct >= 25);
  check('sub-star', byOp.sub.correct >= 25);
  check('mul-magic', byOp.mul.correct >= 25);
  check('div-hero', byOp.div.correct >= 25);
  check('all-rounder', OPERATIONS.every((op) => byOp[op].correct > 0));
  check('english-explorer', byOp.english.correct >= 25);
  check('somali-star', byOp.somali.correct >= 25);
  check('arabic-adventurer', byOp.arabic.correct >= 25);
  check('language-champ', LANGUAGES.every((l) => byOp[l].correct > 0));
  check('big-brain', updated.advancedCorrect >= 10);
  check('never-give-up', updated.gamesPlayed >= 5);
  check('number-ninja', updated.correct >= 100);

  updated.badges = BADGES.map((b) => b.id).filter((id) => earned.has(id));
  const newBadges = BADGES.filter((b) => earned.has(b.id) && !profile.badges.includes(b.id));
  return { stars, newBadges, profile: updated };
}

/**
 * Improvement: compare average accuracy of the latest 3 sessions with the 3 before.
 * Returns null when there isn't enough history yet.
 */
export function improvement(profile: Profile): number | null {
  const s = profile.sessions;
  if (s.length < 4) return null;
  const recent = s.slice(-3);
  const before = s.slice(-6, -3);
  const avg = (xs: SessionRecord[]) => xs.reduce((t, x) => t + x.accuracy, 0) / xs.length;
  return Math.round(avg(recent) - avg(before));
}
