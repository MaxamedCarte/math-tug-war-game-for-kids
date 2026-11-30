export type Operation = 'add' | 'sub' | 'mul' | 'div';
/** Language subjects: multiple-choice word questions. */
export type Language = 'english' | 'somali' | 'arabic';
/** Anything a single question can be about. */
export type Topic = Operation | Language;
export type OpChoice = Operation | 'mixed' | Language;
export type Subject = 'math' | Language;
/** For language subjects: learn the alphabet, words, or a mix of both. */
export type LangFocus = 'both' | 'words' | 'letters';
export type Difficulty = 'beginner' | 'intermediate' | 'advanced';
export type Mode = 'pvp' | 'practice' | 'challenge' | 'mixed';

export const OPERATIONS: Operation[] = ['add', 'sub', 'mul', 'div'];

export const LANGUAGES: Language[] = ['english', 'somali', 'arabic'];
export const TOPICS: Topic[] = [...OPERATIONS, ...LANGUAGES];

export const isLanguage = (c: OpChoice): c is Language => (LANGUAGES as string[]).includes(c);
export const subjectOf = (c: OpChoice): Subject => (isLanguage(c) ? c : 'math');

export const OP_SYMBOL: Record<Topic, string> = {
  add: '+',
  sub: '−',
  mul: '×',
  div: '÷',
  english: 'Aa',
  somali: 'So',
  arabic: 'ع',
};

export const OP_LABEL: Record<OpChoice, string> = {
  add: 'Addition',
  sub: 'Subtraction',
  mul: 'Multiplication',
  div: 'Division',
  mixed: 'Mixed',
  english: 'English',
  somali: 'Somali',
  arabic: 'Arabic',
};

export const DIFFICULTY_LABEL: Record<Difficulty, string> = {
  beginner: 'Beginner',
  intermediate: 'Intermediate',
  advanced: 'Advanced',
};

export interface Question {
  /** Unique key, e.g. "7×8". Used to avoid repeats. */
  key: string;
  a: number;
  b: number;
  op: Topic;
  /** For maths: the result. For multiple choice: the 1-based number of the right choice. */
  answer: number;
  /** Display text, e.g. "7 × 8" or "What is 'lion' in Somali?" */
  text: string;
  /** A big picture to recognise (emoji), shown above the question. */
  picture?: string;
  /** A word shown big on its own (e.g. "بقرة"), answered by tapping its picture. */
  bigWord?: string;
  /** Show only the picture / big word; `text` is kept for screen readers. */
  hideText?: boolean;
  /** Multiple-choice options (language questions). Absent for maths. */
  choices?: string[];
  /** Short step-by-step explanation lines. */
  steps: string[];
}

export type CharacterId = 'zuzu' | 'bloop' | 'pip' | 'mox';

export interface PlayerConfig {
  name: string;
  character: CharacterId;
}

export interface GameConfig {
  mode: Mode;
  operation: OpChoice;
  difficulty: Difficulty;
  /** Language subjects only: alphabet, words or both. */
  focus?: LangFocus;
  /** Rope steps needed to win (from the centre to one side). */
  winSteps: number;
  /** Per-round time limit in seconds; null = no limit. */
  roundSeconds: number | null;
  /** Whole-match clock in seconds (Challenge mode); null = no clock. */
  matchSeconds: number | null;
  /** Number of questions in a practice session. */
  practiceLength: number;
  players: PlayerConfig[];
}

export type AttemptStatus = 'thinking' | 'correct' | 'wrong';

export interface Attempt {
  status: AttemptStatus;
  answer?: number;
  timeMs?: number;
}

export interface OpTally {
  correct: number;
  wrong: number;
}

export interface PlayerStats {
  correct: number;
  wrong: number;
  /** Rounds that ended without this player answering (timeouts / beaten to it). */
  skipped: number;
  streak: number;
  bestStreak: number;
  fastestMs: number | null;
  byOp: Record<Topic, OpTally>;
  advancedCorrect: number;
}

export type GameStatus = 'ready' | 'playing' | 'paused' | 'roundOver' | 'finished';
export type RoundEndReason = 'correct' | 'allWrong' | 'timeout' | null;

export interface GameState {
  config: GameConfig;
  status: GameStatus;
  /** 1-based round counter. */
  round: number;
  question: Question;
  /** Recent question keys to avoid immediate repeats. */
  recent: string[];
  /**
   * Rope position. Negative = towards Player 1 (left), positive = towards Player 2 (right).
   * The game ends when |rope| reaches config.winSteps.
   */
  rope: number;
  roundWinner: number | null;
  roundEndReason: RoundEndReason;
  attempts: Attempt[];
  stats: PlayerStats[];
  roundMsLeft: number | null;
  matchMsLeft: number | null;
  roundElapsedMs: number;
  /** Player index, 'draw', or null while the game is running. */
  winner: number | 'draw' | null;
  /** Rounds won per player. */
  roundsWon: number[];
  /** How each finished round went for each player. */
  history: AttemptStatus[][];
}
