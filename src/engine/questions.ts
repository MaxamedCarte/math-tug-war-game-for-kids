import type { Difficulty, LangFocus, OpChoice, Operation, Question } from './types';
import { OPERATIONS, OP_SYMBOL, isLanguage } from './types';
import { languageQuestion } from './languages';

export type Rng = () => number;

/** Inclusive random integer in [min, max]. */
export function randInt(rng: Rng, min: number, max: number): number {
  return Math.floor(rng() * (max - min + 1)) + min;
}

function pick<T>(rng: Rng, items: readonly T[]): T {
  return items[Math.floor(rng() * items.length)];
}

/** Number ranges for each operation and difficulty. */
function operands(op: Operation, d: Difficulty, rng: Rng): [number, number] {
  switch (op) {
    case 'add': {
      if (d === 'beginner') return [randInt(rng, 1, 10), randInt(rng, 1, 10)];
      if (d === 'intermediate') return [randInt(rng, 10, 60), randInt(rng, 10, 39)];
      return [randInt(rng, 100, 499), randInt(rng, 100, 499)];
    }
    case 'sub': {
      // Always a non-negative answer.
      if (d === 'beginner') {
        const a = randInt(rng, 3, 12);
        return [a, randInt(rng, 1, a - 1)];
      }
      if (d === 'intermediate') {
        const a = randInt(rng, 25, 99);
        return [a, randInt(rng, 10, a - 5)];
      }
      const a = randInt(rng, 250, 999);
      return [a, randInt(rng, 100, a - 50)];
    }
    case 'mul': {
      if (d === 'beginner') return [randInt(rng, 1, 5), randInt(rng, 1, 5)];
      if (d === 'intermediate') return [randInt(rng, 2, 10), randInt(rng, 2, 10)];
      return [randInt(rng, 11, 25), randInt(rng, 11, 19)];
    }
    case 'div': {
      // Build from a multiplication so the answer is always a whole number.
      let divisor: number;
      let quotient: number;
      if (d === 'beginner') {
        divisor = randInt(rng, 2, 5);
        quotient = randInt(rng, 1, 5);
      } else if (d === 'intermediate') {
        divisor = randInt(rng, 2, 10);
        quotient = randInt(rng, 2, 10);
      } else {
        divisor = randInt(rng, 6, 15);
        quotient = randInt(rng, 6, 15);
      }
      return [divisor * quotient, divisor];
    }
  }
}

function compute(op: Operation, a: number, b: number): number {
  switch (op) {
    case 'add':
      return a + b;
    case 'sub':
      return a - b;
    case 'mul':
      return a * b;
    case 'div':
      return a / b;
  }
}

/** Split a number into place-value parts: 278 → [200, 70, 8]. Zero parts are dropped. */
export function placeParts(n: number): number[] {
  const digits = String(n).split('');
  return digits
    .map((d, i) => Number(d) * 10 ** (digits.length - 1 - i))
    .filter((p) => p > 0);
}

/** Friendly step-by-step explanation for a question. */
export function explain(op: Operation, a: number, b: number): string[] {
  const answer = compute(op, a, b);
  switch (op) {
    case 'add': {
      if (b <= 10) {
        return [
          `Start at the bigger number in your head: ${Math.max(a, b)}.`,
          `Count on ${Math.min(a, b)} more: ${countSeq(Math.max(a, b), Math.min(a, b), 1)}.`,
          `So ${a} + ${b} = ${answer}.`,
        ];
      }
      const parts = placeParts(b);
      const lines = [`Break ${b} into easy pieces: ${parts.join(' + ')}.`];
      let running = a;
      for (const p of parts) {
        lines.push(`${running} + ${p} = ${running + p}`);
        running += p;
      }
      lines.push(`So ${a} + ${b} = ${answer}.`);
      return lines;
    }
    case 'sub': {
      if (b <= 10) {
        return [
          `Start at ${a}.`,
          `Count back ${b}: ${countSeq(a, b, -1)}.`,
          `So ${a} − ${b} = ${answer}.`,
        ];
      }
      const parts = placeParts(b);
      const lines = [`Break ${b} into easy pieces: ${parts.join(' + ')}.`, `Take away one piece at a time:`];
      let running = a;
      for (const p of parts) {
        lines.push(`${running} − ${p} = ${running - p}`);
        running -= p;
      }
      lines.push(`So ${a} − ${b} = ${answer}.`);
      return lines;
    }
    case 'mul': {
      const big = Math.max(a, b);
      const small = Math.min(a, b);
      if (small === 0 || small === 1) {
        return [`Any number times ${small} is ${small === 0 ? '0' : 'itself'}.`, `So ${a} × ${b} = ${answer}.`];
      }
      if (big <= 10) {
        const groups = Array.from({ length: small }, () => String(big)).join(' + ');
        return [`${a} × ${b} means ${small} groups of ${big}.`, `${groups} = ${answer}`, `So ${a} × ${b} = ${answer}.`];
      }
      const tens = Math.floor(big / 10) * 10;
      const ones = big - tens;
      const lines = [`Split ${big} into ${tens} and ${ones}.`, `${tens} × ${small} = ${tens * small}`];
      if (ones > 0) lines.push(`${ones} × ${small} = ${ones * small}`);
      lines.push(`Add them: ${tens * small}${ones > 0 ? ` + ${ones * small}` : ''} = ${answer}.`);
      return lines;
    }
    case 'div': {
      return [
        `${a} ÷ ${b} asks: how many groups of ${b} make ${a}?`,
        `Think of the times table: ${b} × ? = ${a}.`,
        `${b} × ${answer} = ${a}, so ${a} ÷ ${b} = ${answer}.`,
      ];
    }
  }
}

function countSeq(start: number, count: number, dir: 1 | -1): string {
  const seq: number[] = [];
  for (let i = 1; i <= count; i++) seq.push(start + dir * i);
  return seq.join(', ');
}

export function makeQuestion(op: Operation, a: number, b: number): Question {
  const answer = compute(op, a, b);
  return {
    key: `${a}${op}${b}`,
    a,
    b,
    op,
    answer,
    text: `${a} ${OP_SYMBOL[op]} ${b}`,
    steps: explain(op, a, b),
  };
}

/**
 * Generate a question for the chosen operation and difficulty.
 * Tries to avoid any key listed in `avoid` (recent questions).
 */
export function generateQuestion(
  choice: OpChoice,
  difficulty: Difficulty,
  rng: Rng = Math.random,
  avoid: readonly string[] = [],
  focus: LangFocus = 'both',
): Question {
  let q: Question | null = null;
  for (let tries = 0; tries < 25; tries++) {
    if (isLanguage(choice)) {
      q = languageQuestion(choice, difficulty, rng, focus);
    } else {
      const op = choice === 'mixed' ? pick(rng, OPERATIONS) : choice;
      const [a, b] = operands(op, difficulty, rng);
      q = makeQuestion(op, a, b);
    }
    if (!avoid.includes(q.key)) return q;
  }
  return q!;
}

/** What a submitted value looks like to a player: the choice text, or the number itself. */
export function answerLabel(q: Question, value: number | undefined): string {
  if (value === undefined) return '';
  return q.choices?.[value - 1] ?? String(value);
}
