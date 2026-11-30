import { Keyboard } from 'lucide-react';
import type { ReactNode } from 'react';
import type { Settings } from '../engine/storage';
import { Modal } from './ui';

interface Props {
  open: boolean;
  settings: Settings;
  onChange: (s: Settings) => void;
  onClose: () => void;
}

function Row({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2 border-b-2 border-ink/5 py-3 last:border-0 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <div className="font-bold">{label}</div>
        {hint && <div className="text-sm text-ink-soft">{hint}</div>}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

function Choice<T extends string | number | null>({ value, options, onChange }: { value: T; options: { v: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div className="flex flex-wrap gap-1.5" role="radiogroup">
      {options.map((o) => (
        <button
          key={String(o.v)}
          type="button"
          role="radio"
          aria-checked={value === o.v}
          onClick={() => onChange(o.v)}
          className={`min-w-12 rounded-xl border-2 px-3 py-1.5 font-bold ${value === o.v ? 'border-ink bg-sun' : 'border-ink/10 bg-white'}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => onChange(!on)}
      className={`relative h-9 w-16 rounded-full border-2 transition ${on ? 'border-mint-dark bg-mint' : 'border-ink/20 bg-ink/15'}`}
    >
      <span className={`absolute top-0.5 h-7 w-7 rounded-full bg-white shadow transition-all ${on ? 'left-[30px]' : 'left-0.5'}`} />
    </button>
  );
}

export function SettingsModal({ open, settings, onChange, onClose }: Props) {
  const set = (patch: Partial<Settings>) => onChange({ ...settings, ...patch });
  return (
    <Modal open={open} onClose={onClose} title="Settings">
      <Row label="Sound effects">
        <Toggle on={settings.sound} onChange={(sound) => set({ sound })} label="Sound effects" />
      </Row>
      <Row label="Music">
        <Toggle on={settings.music} onChange={(music) => set({ music })} label="Music" />
      </Row>
      {(settings.sound || settings.music) && (
        <Row label="Volume">
          <input
            type="range"
            min={0}
            max={1}
            step={0.1}
            value={settings.volume}
            onChange={(e) => set({ volume: Number(e.target.value) })}
            className="w-44 accent-[#8b5cf6]"
            aria-label="Volume"
          />
        </Row>
      )}
      <Row label="Explain answers" hint="Show the step-by-step working automatically after a tricky question">
        <Toggle on={settings.showExplanations} onChange={(showExplanations) => set({ showExplanations })} label="Explain answers" />
      </Row>
      <Row label="Round timer" hint="Seconds to answer each question (Play & Practice)">
        <Choice
          value={settings.roundTimer}
          onChange={(roundTimer) => set({ roundTimer })}
          options={[
            { v: null, label: 'Off' },
            { v: 10, label: '10' },
            { v: 15, label: '15' },
            { v: 20, label: '20' },
            { v: 30, label: '30' },
          ]}
        />
      </Row>
      <Row label="Rope length" hint="Pulls needed to win">
        <Choice
          value={settings.winSteps}
          onChange={(winSteps) => set({ winSteps })}
          options={[
            { v: 3, label: 'Short 3' },
            { v: 5, label: 'Medium 5' },
            { v: 7, label: 'Long 7' },
          ]}
        />
      </Row>
      <Row label="Challenge clock" hint="Length of a Challenge match (seconds)">
        <Choice
          value={settings.challengeSeconds}
          onChange={(challengeSeconds) => set({ challengeSeconds })}
          options={[
            { v: 60, label: '60' },
            { v: 90, label: '90' },
            { v: 120, label: '120' },
            { v: 180, label: '180' },
          ]}
        />
      </Row>
      <Row label="Practice length" hint="Questions per practice session">
        <Choice
          value={settings.practiceLength}
          onChange={(practiceLength) => set({ practiceLength })}
          options={[
            { v: 5, label: '5' },
            { v: 10, label: '10' },
            { v: 15, label: '15' },
            { v: 20, label: '20' },
          ]}
        />
      </Row>
      <div className="mt-2 rounded-2xl bg-sky-light p-3 text-sm">
        <div className="mb-1 flex items-center gap-2 font-bold">
          <Keyboard className="h-4 w-4" /> Keyboard controls
        </div>
        <p>
          <b className="text-p1-dark">Player 1:</b> number keys along the top, <kbd>Backspace</kbd> to fix, <kbd>Enter</kbd> to pull.
        </p>
        <p>
          <b className="text-p2-dark">Player 2:</b> number pad, <kbd>.</kbd> to fix, numpad <kbd>Enter</kbd> or <kbd>+</kbd> to pull.
        </p>
        <p className="mt-1 text-ink-soft">On tablets and phones, each player just taps their own number pad. <kbd>Esc</kbd> pauses.</p>
      </div>
    </Modal>
  );
}
