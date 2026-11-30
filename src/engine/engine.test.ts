import { describe, expect, it } from 'vitest';
import { createGame, createReducer, type GameAction } from './game';
import { explain, generateQuestion, makeQuestion, placeParts } from './questions';
import { applyGame, improvement, newProfile } from './rewards';
import { LANGUAGE_BANKS } from './languages';
import type { Difficulty, GameConfig, GameState, Operation, Topic } from './types';
import { LANGUAGES, OPERATIONS } from './types';

/** Deterministic PRNG (mulberry32) so tests are repeatable. */
function seeded(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const DIFFS: Difficulty[] = ['beginner', 'intermediate', 'advanced'];

function config(over: Partial<GameConfig> = {}): GameConfig {
  return {
    mode: 'pvp',
    operation: 'add',
    difficulty: 'beginner',
    winSteps: 3,
    roundSeconds: null,
    matchSeconds: null,
    practiceLength: 5,
    players: [
      { name: 'Ana', character: 'zuzu' },
      { name: 'Ben', character: 'bloop' },
    ],
    ...over,
  };
}

function setup(over: Partial<GameConfig> = {}, seed = 1) {
  const rng = seeded(seed);
  const reducer = createReducer(rng);
  let state = reducer(createGame(config(over), rng), { type: 'START' });
  const run = (...actions: GameAction[]) => {
    for (const a of actions) state = reducer(state, a);
    return state;
  };
  const submit = (player: number, value: number, round = state.round): GameAction => ({ type: 'SUBMIT', player, value, round });
  return { get state(): GameState { return state; }, run, submit };
}

describe('question generator', () => {
  it.each(OPERATIONS)('%s questions are correct, whole-number and non-negative at every difficulty', (op: Operation) => {
    const rng = seeded(42);
    for (const d of DIFFS) {
      for (let i = 0; i < 500; i++) {
        const q = generateQuestion(op, d, rng);
        expect(q.op).toBe(op);
        expect(Number.isInteger(q.answer)).toBe(true);
        expect(q.answer).toBeGreaterThanOrEqual(0);
        const expected = { add: q.a + q.b, sub: q.a - q.b, mul: q.a * q.b, div: q.a / q.b }[op];
        expect(q.answer).toBe(expected);
        if (op === 'div') expect(q.a % q.b).toBe(0);
        expect(q.steps.length).toBeGreaterThan(0);
        expect(q.steps.join(' ')).toContain(String(q.answer));
      }
    }
  });

  it('difficulty ranges grow from beginner to advanced', () => {
    const rng = seeded(7);
    const maxOperand = (op: Operation, d: Difficulty) => {
      let m = 0;
      for (let i = 0; i < 300; i++) {
        const q = generateQuestion(op, d, rng);
        m = Math.max(m, q.a, q.b);
      }
      return m;
    };
    for (const op of OPERATIONS) {
      expect(maxOperand(op, 'beginner')).toBeLessThan(maxOperand(op, 'advanced'));
    }
    expect(maxOperand('add', 'beginner')).toBeLessThanOrEqual(10);
    expect(maxOperand('add', 'advanced')).toBeGreaterThanOrEqual(100);
  });

  it('mixed mode produces all four operations', () => {
    const rng = seeded(3);
    const seen = new Set<Topic>();
    for (let i = 0; i < 200; i++) seen.add(generateQuestion('mixed', 'intermediate', rng).op);
    expect([...seen].sort()).toEqual([...OPERATIONS].sort());
  });

  it('avoids recently used questions', () => {
    const rng = seeded(9);
    const recent: string[] = [];
    for (let i = 0; i < 10; i++) {
      const q = generateQuestion('mul', 'intermediate', rng, recent);
      expect(recent).not.toContain(q.key);
      recent.push(q.key);
    }
  });

  it('explanations walk through the working', () => {
    expect(placeParts(278)).toEqual([200, 70, 8]);
    expect(placeParts(305)).toEqual([300, 5]);
    expect(explain('add', 145, 278)).toContain('145 + 200 = 345');
    expect(explain('sub', 325, 178).at(-1)).toBe('So 325 − 178 = 147.');
    expect(explain('mul', 24, 15)).toContain('20 × 15 = 300');
    expect(explain('div', 144, 12).at(-1)).toContain('12 × 12 = 144');
    expect(makeQuestion('div', 72, 8).answer).toBe(9);
  });
});

describe('game engine – rounds', () => {
  it('both players receive the same single question', () => {
    const g = setup();
    expect(g.state.attempts).toHaveLength(2);
    expect(g.state.question.text).toMatch(/^\d+ \+ \d+$/);
  });

  it.each([0, 1])('player %i answering correctly first wins the round and pulls the rope', (p) => {
    const g = setup();
    const s = g.run(g.submit(p, g.state.question.answer));
    expect(s.status).toBe('roundOver');
    expect(s.roundWinner).toBe(p);
    expect(s.rope).toBe(p === 0 ? -1 : 1);
    expect(s.stats[p].correct).toBe(1);
  });

  it('a second correct answer cannot also win the same round', () => {
    const g = setup();
    const ans = g.state.question.answer;
    const s = g.run(g.submit(0, ans), g.submit(1, ans));
    expect(s.roundWinner).toBe(0);
    expect(s.rope).toBe(-1);
    expect(s.stats[1].correct).toBe(0);
    expect(s.roundsWon).toEqual([1, 0]);
  });

  it('wrong answers never move the rope and lock that player for the round', () => {
    const g = setup();
    const ans = g.state.question.answer;
    let s = g.run(g.submit(0, ans + 1));
    expect(s.rope).toBe(0);
    expect(s.status).toBe('playing');
    expect(s.attempts[0].status).toBe('wrong');
    // duplicate submission by the same player is ignored, even if now correct
    s = g.run(g.submit(0, ans));
    expect(s.attempts[0].status).toBe('wrong');
    expect(s.stats[0]).toMatchObject({ correct: 0, wrong: 1 });
    // the other player can still win it
    s = g.run(g.submit(1, ans));
    expect(s.roundWinner).toBe(1);
    expect(s.rope).toBe(1);
  });

  it('round ends with no winner when both players are wrong', () => {
    const g = setup();
    const ans = g.state.question.answer;
    const s = g.run(g.submit(0, ans + 1), g.submit(1, ans + 2));
    expect(s.status).toBe('roundOver');
    expect(s.roundEndReason).toBe('allWrong');
    expect(s.roundWinner).toBeNull();
    expect(s.rope).toBe(0);
  });

  it('ignores answers after the round ended and answers for an old round', () => {
    const g = setup();
    const firstAnswer = g.state.question.answer;
    let s = g.run(g.submit(0, firstAnswer));
    s = g.run(g.submit(1, firstAnswer)); // after round end
    expect(s.stats[1].correct).toBe(0);
    s = g.run({ type: 'NEXT_ROUND' });
    expect(s.round).toBe(2);
    expect(s.attempts.every((a) => a.status === 'thinking')).toBe(true);
    s = g.run(g.submit(1, s.question.answer, 1)); // stale round id
    expect(s.status).toBe('playing');
    expect(s.attempts[1].status).toBe('thinking');
  });

  it('ignores answers while ready or paused, and invalid players', () => {
    const rng = seeded(1);
    const reducer = createReducer(rng);
    const ready = createGame(config(), rng);
    expect(reducer(ready, { type: 'SUBMIT', player: 0, value: ready.question.answer, round: 1 })).toBe(ready);
    let s = reducer(ready, { type: 'START' });
    s = reducer(s, { type: 'PAUSE' });
    expect(reducer(s, { type: 'SUBMIT', player: 0, value: s.question.answer, round: 1 })).toBe(s);
    s = reducer(s, { type: 'RESUME' });
    expect(reducer(s, { type: 'SUBMIT', player: 5, value: s.question.answer, round: 1 })).toBe(s);
    expect(reducer(s, { type: 'TICK', dt: 100 }).roundElapsedMs).toBe(100);
  });

  it('NEXT_ROUND resets the round with a new question and keeps the rope', () => {
    const g = setup();
    const q1 = g.state.question.key;
    let s = g.run(g.submit(1, g.state.question.answer), { type: 'NEXT_ROUND' });
    expect(s.question.key).not.toBe(q1);
    expect(s.rope).toBe(1);
    expect(s.roundWinner).toBeNull();
    // NEXT_ROUND while playing does nothing
    const before = s;
    s = g.run({ type: 'NEXT_ROUND' });
    expect(s).toBe(before);
  });
});

describe('game engine – winning', () => {
  it('ends the game when a player pulls the rope all the way', () => {
    const g = setup({ winSteps: 3 });
    for (let i = 0; i < 2; i++) g.run(g.submit(1, g.state.question.answer), { type: 'NEXT_ROUND' });
    // Player 0 pulls one back
    g.run(g.submit(0, g.state.question.answer), { type: 'NEXT_ROUND' });
    expect(g.state.rope).toBe(1);
    for (let i = 0; i < 2; i++) {
      g.run(g.submit(1, g.state.question.answer));
      if (g.state.status !== 'finished') g.run({ type: 'NEXT_ROUND' });
    }
    expect(g.state.status).toBe('finished');
    expect(g.state.winner).toBe(1);
    expect(g.state.rope).toBe(3);
    expect(g.state.roundsWon).toEqual([1, 4]);
    // nothing changes after the game is finished
    const done = g.state;
    expect(g.run({ type: 'NEXT_ROUND' }, g.submit(0, done.question.answer))).toBe(done);
  });

  it('tracks streaks and per-operation tallies', () => {
    const g = setup({ operation: 'mixed', winSteps: 10 });
    for (let i = 0; i < 4; i++) g.run(g.submit(0, g.state.question.answer), { type: 'NEXT_ROUND' });
    g.run(g.submit(0, -1), g.submit(1, g.state.question.answer));
    const s = g.state.stats[0];
    expect(s.bestStreak).toBe(4);
    expect(s.streak).toBe(0);
    const total = Object.values(s.byOp).reduce((t, x) => t + x.correct + x.wrong, 0);
    expect(total).toBe(5);
  });
});

describe('game engine – timers', () => {
  it('round timer times out the round without moving the rope', () => {
    const g = setup({ roundSeconds: 10 });
    g.run({ type: 'TICK', dt: 9_900 });
    expect(g.state.status).toBe('playing');
    const s = g.run({ type: 'TICK', dt: 200 });
    expect(s.status).toBe('roundOver');
    expect(s.roundEndReason).toBe('timeout');
    expect(s.rope).toBe(0);
    expect(s.stats[0].skipped).toBe(1);
    expect(g.run({ type: 'NEXT_ROUND' }).roundMsLeft).toBe(10_000);
  });

  it('timer does not run during round-over or pause', () => {
    const g = setup({ roundSeconds: 10, matchSeconds: 60 });
    g.run({ type: 'PAUSE' }, { type: 'TICK', dt: 5_000 });
    expect(g.state.roundMsLeft).toBe(10_000);
    g.run({ type: 'RESUME' }, g.submit(0, g.state.question.answer), { type: 'TICK', dt: 5_000 });
    expect(g.state.matchMsLeft).toBe(60_000);
  });

  it('challenge clock ends the match; rope position decides the winner', () => {
    const g = setup({ mode: 'challenge', matchSeconds: 30, roundSeconds: 15, winSteps: 5 });
    g.run(g.submit(0, g.state.question.answer), { type: 'NEXT_ROUND' });
    g.run({ type: 'TICK', dt: 15_000 }); // round 2 times out, 15s of match clock left
    expect(g.state.roundEndReason).toBe('timeout');
    g.run({ type: 'NEXT_ROUND' }, { type: 'TICK', dt: 10_000 });
    expect(g.state.status).toBe('playing');
    const s = g.run({ type: 'TICK', dt: 5_000 });
    expect(s.status).toBe('finished');
    expect(s.winner).toBe(0);
  });

  it('challenge clock with a centred rope and equal rounds is a draw', () => {
    const g = setup({ mode: 'challenge', matchSeconds: 5 });
    const s = g.run({ type: 'TICK', dt: 5_000 });
    expect(s.status).toBe('finished');
    expect(s.winner).toBe('draw');
  });
});

describe('practice mode', () => {
  it('single player plays a fixed number of questions; wrong answers end the round', () => {
    const g = setup({ mode: 'practice', practiceLength: 3, players: [{ name: 'Ana', character: 'pip' }] });
    g.run(g.submit(0, g.state.question.answer));
    expect(g.state.status).toBe('roundOver');
    g.run({ type: 'NEXT_ROUND' });
    g.run(g.submit(0, -5));
    expect(g.state.roundEndReason).toBe('allWrong');
    expect(g.state.rope).toBe(0);
    g.run({ type: 'NEXT_ROUND' });
    g.run(g.submit(0, g.state.question.answer));
    expect(g.state.status).toBe('finished');
    expect(g.state.stats[0]).toMatchObject({ correct: 2, wrong: 1 });
  });
});

describe('rewards', () => {
  it('rewards effort for both players and grants badges', () => {
    const g = setup({ winSteps: 1 });
    g.run(g.submit(1, g.state.question.answer + 1), g.submit(0, g.state.question.answer));
    const winner = applyGame(newProfile('Ana'), g.state, 0);
    const other = applyGame(newProfile('Ben'), g.state, 1);
    expect(winner.stars).toBe(1 + 1 + 3);
    expect(other.stars).toBe(1); // still rewarded for playing
    expect(winner.newBadges.map((b) => b.id)).toEqual(expect.arrayContaining(['first-pull', 'champion']));
    expect(winner.profile.sessions[0]).toMatchObject({ correct: 1, wrong: 0, accuracy: 100, won: true });
    expect(other.profile.sessions[0]).toMatchObject({ correct: 0, wrong: 1, accuracy: 0, won: false });
    // badges are not granted twice
    expect(applyGame(winner.profile, g.state, 0).newBadges).toEqual([]);
  });

  it('measures improvement across sessions', () => {
    const p = newProfile('Ana');
    p.sessions = [40, 50, 60, 70, 80, 90].map((accuracy) => ({
      date: '', mode: 'practice', operation: 'add', difficulty: 'beginner', correct: 0, wrong: 0, accuracy, won: false,
    }));
    expect(improvement(p)).toBe(30);
    expect(improvement(newProfile('x'))).toBeNull();
  });
});

describe('round history', () => {
  it('logs each finished round', () => {
    const g = setup();
    g.run(g.submit(0, -1), g.submit(1, g.state.question.answer), { type: 'NEXT_ROUND' }, { type: 'TICK', dt: 1 });
    g.run(g.submit(1, -1), g.submit(0, -1));
    expect(g.state.history).toEqual([
      ['wrong', 'correct'],
      ['wrong', 'wrong'],
    ]);
  });
});

describe('language subjects', () => {
  const DIFFS: Difficulty[] = ['beginner', 'intermediate', 'advanced'];

  it.each(LANGUAGES)('%s questions have 4 distinct choices and a valid answer', (lang) => {
    const rng = seeded(11);
    for (const d of DIFFS) {
      for (let i = 0; i < 300; i++) {
        const q = generateQuestion(lang, d, rng);
        expect(q.op).toBe(lang);
        expect(q.choices).toHaveLength(4);
        expect(new Set(q.choices).size).toBe(4);
        expect(q.answer).toBeGreaterThanOrEqual(1);
        expect(q.answer).toBeLessThanOrEqual(4);
        expect(q.steps.length).toBeGreaterThan(0);
      }
    }
  });

  it.each(LANGUAGES)('%s alphabet questions are valid at every level', (lang) => {
    const rng = seeded(21);
    for (const d of DIFFS) {
      for (let i = 0; i < 400; i++) {
        const q = generateQuestion(lang, d, rng, [], 'letters');
        expect(q.key).toContain('-abc-');
        expect(q.choices).toHaveLength(4);
        expect(new Set(q.choices).size).toBe(4);
        expect(q.answer).toBeGreaterThanOrEqual(1);
        expect(q.answer).toBeLessThanOrEqual(4);
      }
    }
  });

  it('alphabet answers are right', () => {
    const rng = seeded(4);
    const { SOMALI_ABC, ARABIC_LETTERS } = LANGUAGE_BANKS;
    for (let i = 0; i < 300; i++) {
      const q = generateQuestion('somali', 'intermediate', rng, [], 'letters');
      const right = q.choices![q.answer - 1];
      const after = q.text.match(/after (\S+)\?/);
      if (after) expect(SOMALI_ABC.indexOf(right)).toBe(SOMALI_ABC.indexOf(after[1]) + 1);
      const first = q.text.match(/“(.+)” \(/);
      if (first) expect(first[1].toUpperCase().startsWith(right)).toBe(true);
    }
    for (let i = 0; i < 300; i++) {
      const q = generateQuestion('english', 'advanced', rng, [], 'letters');
      if (q.text.includes('ABC order')) expect(q.choices![q.answer - 1]).toBe([...q.choices!].sort()[0]);
    }
    for (let i = 0; i < 300; i++) {
      const q = generateQuestion('arabic', 'beginner', rng, [], 'letters');
      const shown = q.text.match(/this\?\s+(\S)$/);
      if (shown) expect(ARABIC_LETTERS.find((l) => l[0] === shown[1])![1]).toBe(q.choices![q.answer - 1]);
    }
    // KH / SH / DH count as one Somali letter
    expect(SOMALI_ABC).toContain('SH');
    expect(SOMALI_ABC).toHaveLength(26);
    expect(ARABIC_LETTERS).toHaveLength(28);
  });

  it('words-only focus never asks alphabet questions', () => {
    const rng = seeded(9);
    for (const lang of LANGUAGES) {
      for (let i = 0; i < 200; i++) expect(generateQuestion(lang, 'beginner', rng, [], 'words').key).not.toContain('-abc-');
    }
  });

  it('picture categories have a different picture for every word', () => {
    for (const bank of [LANGUAGE_BANKS.SOMALI, LANGUAGE_BANKS.ARABIC]) {
      for (const cat of bank.filter((c) => c.picture)) {
        expect(new Set(cat.words.map((w) => w[2])).size).toBe(cat.words.length);
      }
    }
  });

  it('picture words are asked with pictures, not the English word', () => {
    const rng = seeded(31);
    let pictures = 0;
    let findPicture = 0;
    for (let i = 0; i < 400; i++) {
      const q = generateQuestion('somali', 'beginner', rng, [], 'words');
      if (q.picture) {
        pictures++;
        if (q.key.startsWith('somali-pic-')) expect(q.text).not.toContain(q.key.replace('somali-pic-', '“'));
      }
      if (q.key.startsWith('somali-findpic-')) findPicture++;
    }
    expect(pictures).toBeGreaterThan(100);
    expect(findPicture).toBeGreaterThan(100);
  });

  it('counting pictures show the right number of objects', () => {
    const rng = seeded(8);
    for (let i = 0; i < 500; i++) {
      const q = generateQuestion('arabic', 'beginner', rng, [], 'words');
      if (q.text.startsWith('How many')) {
        const n = q.picture!.split(' ').length;
        const nums = LANGUAGE_BANKS.ARABIC[0].words;
        expect(q.choices![q.answer - 1].startsWith(nums[n - 1][1])).toBe(true);
      }
    }
  });

  it('every English spelling item has four different options', () => {
    for (const items of Object.values(LANGUAGE_BANKS.ENGLISH_SPELLING)) {
      for (const [right, , ...wrong] of items) expect(new Set([right, ...wrong]).size).toBe(4);
    }
  });

  it('every English item has four different options', () => {
    for (const items of Object.values(LANGUAGE_BANKS.ENGLISH)) {
      for (const [, ...opts] of items) expect(new Set(opts.slice(0, 4)).size).toBe(4);
    }
  });

  it('vocabulary categories have enough words for 4 choices and no duplicate words', () => {
    for (const bank of [LANGUAGE_BANKS.SOMALI, LANGUAGE_BANKS.ARABIC]) {
      for (const cat of bank) {
        expect(cat.words.length).toBeGreaterThanOrEqual(4);
        expect(new Set(cat.words.map((w) => w[0])).size).toBe(cat.words.length);
        expect(new Set(cat.words.map((w) => w[1])).size).toBe(cat.words.length);
      }
    }
  });

  it('a Somali tug-of-war plays through with choice answers and records stats', () => {
    const rng = seeded(5);
    const reducer = createReducer(rng);
    const config: GameConfig = {
      mode: 'pvp',
      operation: 'somali',
      difficulty: 'beginner',
      winSteps: 3,
      roundSeconds: null,
      matchSeconds: null,
      practiceLength: 10,
      players: [
        { name: 'Ayaan', character: 'zuzu' },
        { name: 'Bilal', character: 'bloop' },
      ],
    };
    let s = reducer(createGame(config, rng), { type: 'START' });
    for (let i = 0; i < 3; i++) {
      const wrong = (s.question.answer % 4) + 1;
      s = reducer(s, { type: 'SUBMIT', player: 1, value: wrong, round: s.round });
      s = reducer(s, { type: 'SUBMIT', player: 0, value: s.question.answer, round: s.round });
      if (s.status !== 'finished') s = reducer(s, { type: 'NEXT_ROUND' });
    }
    expect(s.status).toBe('finished');
    expect(s.winner).toBe(0);
    expect(s.stats[0].byOp.somali.correct).toBe(3);
    expect(s.stats[1].byOp.somali.wrong).toBe(3);
    const { profile } = applyGame(newProfile('Ayaan'), s, 0);
    expect(profile.byOp.somali.correct).toBe(3);
  });
});
