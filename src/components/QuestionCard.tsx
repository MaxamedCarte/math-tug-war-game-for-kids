import { AnimatePresence, motion } from 'framer-motion';
import { Lightbulb } from 'lucide-react';
import { useState } from 'react';
import type { Question } from '../engine/types';
import { OP_LABEL } from '../engine/types';

const OP_COLORS = {
  add: 'bg-mint',
  sub: 'bg-berry',
  mul: 'bg-grape',
  div: 'bg-p2',
  english: 'bg-p1',
  somali: 'bg-p2',
  arabic: 'bg-mint',
} as const;

export function QuestionCard({
  question,
  round,
  roundMsLeft,
  roundTotalMs,
  revealed,
}: {
  question: Question;
  round: number;
  roundMsLeft: number | null;
  roundTotalMs: number | null;
  revealed: boolean;
}) {
  const frac = roundMsLeft !== null && roundTotalMs ? roundMsLeft / roundTotalMs : null;
  const urgent = roundMsLeft !== null && roundMsLeft <= 5000;
  return (
    <div className="relative flex items-center justify-center">
      <AnimatePresence mode="popLayout">
        <motion.div
          key={round}
          className="relative flex items-center gap-3 rounded-[28px] border-4 border-ink bg-white max-w-full px-[clamp(12px,4vw,40px)] py-[clamp(4px,1.2vh,14px)] shadow-[0_8px_0_#2B2D42]"
          initial={{ scale: 0.3, rotate: -8, opacity: 0 }}
          animate={{ scale: 1, rotate: 0, opacity: 1 }}
          exit={{ scale: 0.6, opacity: 0, y: -20 }}
          transition={{ type: 'spring', stiffness: 420, damping: 18 }}
        >
          <span
            className={`absolute -top-3.5 left-5 rounded-full px-3 py-0.5 text-xs font-bold uppercase tracking-wide text-white ${OP_COLORS[question.op]}`}
          >
            {OP_LABEL[question.op]} · Q{round}
          </span>
          {question.choices ? (
            <span data-testid="question" data-answer-key={question.key} dir="auto" className="flex max-w-[min(90vw,720px)] flex-col items-center text-center text-[clamp(20px,min(4.6vh,6vw),40px)] short:text-[20px] font-bold leading-tight">
              <QuestionPrompt question={question} />
              {revealed && (
                <motion.span
                  className="mt-1 block text-mint-dark"
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring', stiffness: 500, damping: 12 }}
                >
                  ✅ {question.choices[question.answer - 1]}
                </motion.span>
              )}
            </span>
          ) : (
          <span data-testid="question" data-answer-key={question.key} className="whitespace-nowrap text-[clamp(28px,min(7.5vh,10vw),76px)] short:text-[28px] font-bold leading-none tabular-nums">
            {question.text} ={' '}
            {revealed ? (
              <motion.span
                className="text-mint-dark"
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 500, damping: 12 }}
              >
                {question.answer}
              </motion.span>
            ) : (
              <span className="text-grape">?</span>
            )}
          </span>
          )}
          {frac !== null && (
            <TimerRing frac={frac} seconds={Math.ceil((roundMsLeft ?? 0) / 1000)} urgent={urgent} />
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

function TimerRing({ frac, seconds, urgent }: { frac: number; seconds: number; urgent: boolean }) {
  const r = 20;
  const c = 2 * Math.PI * r;
  return (
    <motion.div
      className="relative grid h-[clamp(40px,7vh,56px)] w-[clamp(40px,7vh,56px)] shrink-0 place-items-center"
      animate={urgent ? { scale: [1, 1.12, 1] } : { scale: 1 }}
      transition={urgent ? { repeat: Infinity, duration: 1 } : {}}
      aria-label={`${seconds} seconds left`}
    >
      <svg viewBox="0 0 48 48" className="absolute inset-0 -rotate-90">
        <circle cx="24" cy="24" r={r} fill="none" stroke="#e8ecf5" strokeWidth="6" />
        <circle
          cx="24"
          cy="24"
          r={r}
          fill="none"
          stroke={urgent ? '#FF4D6D' : '#FFD23F'}
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - frac)}
          style={{ transition: 'stroke-dashoffset 120ms linear' }}
        />
      </svg>
      <span className={`relative text-lg font-bold ${urgent ? 'text-berry' : 'text-ink'}`}>{seconds}</span>
    </motion.div>
  );
}

/** The answer + optional step-by-step explanation shown between rounds. */
export function Explanation({ question, startOpen }: { question: Question; startOpen: boolean }) {
  const [open, setOpen] = useState(startOpen);
  return (
    <div className="w-full">
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="mx-auto flex items-center gap-2 rounded-full bg-sun px-4 py-2 font-bold text-ink shadow"
        >
          <Lightbulb className="h-5 w-5" /> Show me how
        </button>
      ) : (
        <motion.ol
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          className="mx-auto max-w-md space-y-1 text-left"
        >
          {question.steps.map((s, i) => (
            <motion.li
              key={i}
              className="flex items-start gap-2 rounded-xl bg-sun/25 px-3 py-1.5 text-[clamp(14px,2.2vh,18px)] font-medium"
              initial={{ x: -20, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ delay: i * 0.15 }}
            >
              <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-sun text-xs font-bold">{i + 1}</span>
              {s}
            </motion.li>
          ))}
        </motion.ol>
      )}
    </div>
  );
}

/** The big picture to recognise. Counting pictures (several emoji) get smaller and wrap. */
export function Picture({ picture }: { picture: string }) {
  const many = picture.includes(' ');
  return (
    <motion.span
      role="img"
      aria-label="picture"
      className={`mb-1 block max-w-[min(80vw,560px)] leading-none ${
        many ? 'text-[clamp(28px,min(6vh,8vw),52px)] tracking-tight' : 'text-[clamp(56px,min(13vh,18vw),120px)] short:text-[48px]'
      }`}
      initial={{ scale: 0.4, rotate: -10 }}
      animate={{ scale: 1, rotate: 0 }}
      transition={{ type: 'spring', stiffness: 380, damping: 12, delay: 0.1 }}
    >
      {picture}
    </motion.span>
  );
}

/** Picture, big word and/or the question sentence (hidden from view when the picture says it all). */
export function QuestionPrompt({ question }: { question: Question }) {
  return (
    <>
      {question.picture && <Picture picture={question.picture} />}
      {question.bigWord && (
        <motion.span
          dir="auto"
          className="block text-[clamp(40px,min(9vh,12vw),84px)] short:text-[36px] leading-tight text-grape-dark"
          initial={{ scale: 0.4 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', stiffness: 380, damping: 12, delay: 0.1 }}
        >
          {question.bigWord}
        </motion.span>
      )}
      <span className={question.hideText ? 'sr-only' : undefined}>{question.text}</span>
    </>
  );
}
