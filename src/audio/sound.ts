/**
 * Tiny synthesized sound kit using the Web Audio API — no audio files needed.
 * Every sound is short and friendly; the "wrong" sound is a soft, gentle boop.
 */

type SoundName = 'tap' | 'correct' | 'wrong' | 'pull' | 'tick' | 'go' | 'count' | 'win' | 'badge' | 'timeout';

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let enabled = true;
let volume = 0.7;

/** Shared AudioContext (also used by the background music). Created lazily. */
export function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  if (!ctx) {
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = volume * 0.5;
    master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended' && !document.hidden) void ctx.resume();
  return ctx;
}

function audio(): { ctx: AudioContext; out: GainNode } | null {
  if (!enabled) return null;
  const c = getAudioContext();
  if (!c) return null;
  master!.gain.value = volume * 0.5;
  return { ctx: c, out: master! };
}

export function configureSound(on: boolean, vol: number) {
  enabled = on;
  volume = vol;
  if (master) master.gain.value = vol * 0.5;
}

function tone(freq: number, start: number, dur: number, type: OscillatorType = 'sine', gain = 0.6, slideTo?: number) {
  const a = audio();
  if (!a) return;
  const t0 = a.ctx.currentTime + start;
  const osc = a.ctx.createOscillator();
  const g = a.ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(a.out);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noise(start: number, dur: number, gain = 0.25, freq = 900) {
  const a = audio();
  if (!a) return;
  const t0 = a.ctx.currentTime + start;
  const len = Math.floor(a.ctx.sampleRate * dur);
  const buf = a.ctx.createBuffer(1, len, a.ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = a.ctx.createBufferSource();
  src.buffer = buf;
  const filter = a.ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(freq, t0);
  filter.frequency.exponentialRampToValueAtTime(freq * 3, t0 + dur);
  const g = a.ctx.createGain();
  g.gain.setValueAtTime(gain, t0);
  src.connect(filter).connect(g).connect(a.out);
  src.start(t0);
}

const NOTES = { C5: 523.25, D5: 587.33, E5: 659.25, G5: 783.99, A5: 880, C6: 1046.5, E6: 1318.5, G4: 392 };

export function play(name: SoundName) {
  switch (name) {
    case 'tap':
      tone(660, 0, 0.06, 'triangle', 0.25);
      break;
    case 'count':
      tone(NOTES.G4, 0, 0.18, 'triangle', 0.5);
      break;
    case 'go':
      tone(NOTES.C5, 0, 0.12, 'square', 0.25);
      tone(NOTES.G5, 0.08, 0.3, 'square', 0.25);
      break;
    case 'correct':
      tone(NOTES.C5, 0, 0.12, 'triangle', 0.5);
      tone(NOTES.E5, 0.08, 0.12, 'triangle', 0.5);
      tone(NOTES.G5, 0.16, 0.25, 'triangle', 0.5);
      break;
    case 'wrong':
      // Gentle "hmm?" — two soft low notes, never harsh.
      tone(330, 0, 0.16, 'sine', 0.35, 300);
      tone(294, 0.14, 0.22, 'sine', 0.3, 260);
      break;
    case 'pull':
      noise(0, 0.35, 0.35, 500);
      tone(180, 0, 0.3, 'sawtooth', 0.12, 90);
      break;
    case 'tick':
      tone(1200, 0, 0.04, 'square', 0.12);
      break;
    case 'timeout':
      tone(NOTES.E5, 0, 0.15, 'triangle', 0.35);
      tone(NOTES.C5, 0.15, 0.3, 'triangle', 0.35);
      break;
    case 'badge':
      [NOTES.E5, NOTES.G5, NOTES.C6, NOTES.E6].forEach((f, i) => tone(f, i * 0.07, 0.25, 'sine', 0.4));
      break;
    case 'win': {
      const seq = [NOTES.C5, NOTES.E5, NOTES.G5, NOTES.C6, NOTES.G5, NOTES.C6];
      const times = [0, 0.12, 0.24, 0.36, 0.6, 0.72];
      seq.forEach((f, i) => tone(f, times[i], i === seq.length - 1 ? 0.7 : 0.18, 'square', 0.22));
      seq.forEach((f, i) => tone(f / 2, times[i], 0.2, 'triangle', 0.3));
      break;
    }
  }
}
