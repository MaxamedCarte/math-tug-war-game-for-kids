/**
 * Cheerful background music, synthesized with the Web Audio API — no audio files.
 * Two original looping tunes: a relaxed one for menus and a bouncier one for matches.
 * Browsers only allow audio after the first tap/keypress, so playback starts then.
 */
import { getAudioContext } from './sound';

export type TrackName = 'menu' | 'game';

type Step = string | null; // note like "E5" / "F#4", or null for a rest

interface Track {
  bpm: number;
  melody: Step[]; // one entry per eighth note
  bass: Step[];
  drums: boolean;
  lead: OscillatorType;
}

// Bass pattern helper: root - fifth - octave - fifth, one bar of eighths.
const bar = (root: string, fifth: string, octave: string): Step[] => [root, null, fifth, null, octave, null, fifth, null];

const TRACKS: Record<TrackName, Track> = {
  menu: {
    bpm: 104,
    lead: 'triangle',
    drums: false,
    // C – Am – F – G, twice with a variation
    melody: [
      'E5', null, 'G5', null, 'A5', 'G5', 'E5', null,
      'C5', null, 'E5', null, 'D5', 'C5', 'A4', null,
      'F5', null, 'A5', null, 'G5', 'F5', 'D5', null,
      'D5', null, 'G5', null, 'F5', 'E5', 'D5', null,
      'G5', null, 'E5', null, 'C6', null, 'G5', null,
      'A5', null, 'E5', null, 'C5', null, 'E5', null,
      'F5', 'E5', 'D5', 'C5', 'A4', null, 'C5', null,
      'B4', null, 'D5', null, 'G5', null, null, null,
    ],
    bass: [
      ...bar('C3', 'G3', 'C4'), ...bar('A2', 'E3', 'A3'), ...bar('F2', 'C3', 'F3'), ...bar('G2', 'D3', 'G3'),
      ...bar('C3', 'G3', 'C4'), ...bar('A2', 'E3', 'A3'), ...bar('F2', 'C3', 'F3'), ...bar('G2', 'D3', 'G3'),
    ],
  },
  game: {
    bpm: 138,
    lead: 'square',
    drums: true,
    // G – Em – C – D, twice with a variation
    melody: [
      'B5', null, 'B5', 'D6', null, 'B5', 'G5', null,
      'G5', null, 'G5', 'B5', null, 'G5', 'E5', null,
      'E5', null, 'G5', 'C6', null, 'B5', 'A5', 'G5',
      'F#5', null, 'A5', null, 'D6', null, 'A5', null,
      'D6', null, 'B5', null, 'G5', null, 'B5', 'D6',
      'E6', null, 'B5', null, 'G5', null, 'E5', null,
      'C6', 'B5', 'A5', 'G5', 'E5', null, 'G5', null,
      'F#5', 'G5', 'A5', 'B5', 'A5', null, null, null,
    ],
    bass: [
      ...bar('G2', 'D3', 'G3'), ...bar('E2', 'B2', 'E3'), ...bar('C3', 'G3', 'C4'), ...bar('D3', 'A3', 'D4'),
      ...bar('G2', 'D3', 'G3'), ...bar('E2', 'B2', 'E3'), ...bar('C3', 'G3', 'C4'), ...bar('D3', 'A3', 'D4'),
    ],
  },
};

const SEMI: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
function freq(note: string): number {
  const m = /^([A-G])(#|b)?(\d)$/.exec(note);
  if (!m) return 440;
  const midi = 12 * (Number(m[3]) + 1) + SEMI[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
  return 440 * 2 ** ((midi - 69) / 12);
}

let enabled = true;
let volume = 0.7;
let out: GainNode | null = null; // music master
let wanted: TrackName | null = null;
let startTimer: ReturnType<typeof setTimeout> | null = null;

// Current playback
let playing: { name: TrackName; bus: GainNode; timer: ReturnType<typeof setInterval> } | null = null;

const LEVEL = 0.22; // music sits well under the sound effects

function output(ctx: AudioContext): GainNode {
  if (!out) {
    out = ctx.createGain();
    out.gain.value = volume * LEVEL;
    out.connect(ctx.destination);
  }
  return out;
}

function note(ctx: AudioContext, dest: AudioNode, f: number, t: number, dur: number, type: OscillatorType, gain: number) {
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(f, t);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(dest);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

function kick(ctx: AudioContext, dest: AudioNode, t: number) {
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.frequency.setValueAtTime(150, t);
  osc.frequency.exponentialRampToValueAtTime(45, t + 0.12);
  g.gain.setValueAtTime(0.7, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
  osc.connect(g).connect(dest);
  osc.start(t);
  osc.stop(t + 0.2);
}

let noiseBuf: AudioBuffer | null = null;
function hit(ctx: AudioContext, dest: AudioNode, t: number, dur: number, gain: number, cutoff: number) {
  if (!noiseBuf) {
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.3, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;
  const f = ctx.createBiquadFilter();
  f.type = 'highpass';
  f.frequency.value = cutoff;
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(dest);
  src.start(t);
  src.stop(t + dur + 0.02);
}

function begin(name: TrackName) {
  const ctx = getAudioContext();
  if (!ctx) return;
  const track = TRACKS[name];
  const bus = ctx.createGain();
  const lowpass = ctx.createBiquadFilter(); // soften the square lead
  lowpass.type = 'lowpass';
  lowpass.frequency.value = 2600;
  bus.connect(lowpass).connect(output(ctx));
  bus.gain.setValueAtTime(0.0001, ctx.currentTime);
  bus.gain.exponentialRampToValueAtTime(1, ctx.currentTime + 0.8);

  const stepDur = 60 / track.bpm / 2;
  let step = 0;
  let next = ctx.currentTime + 0.1;
  const tick = () => {
    while (next < ctx.currentTime + 0.15) {
      const i = step % track.melody.length;
      const m = track.melody[i];
      if (m) note(ctx, bus, freq(m), next, stepDur * 1.6, track.lead, track.lead === 'square' ? 0.16 : 0.4);
      const b = track.bass[i % track.bass.length];
      if (b) note(ctx, bus, freq(b), next, stepDur * 1.8, 'triangle', 0.45);
      if (track.drums) {
        const beat = i % 8;
        if (beat === 0 || beat === 4) kick(ctx, bus, next);
        if (beat === 2 || beat === 6) hit(ctx, bus, next, 0.12, 0.18, 1500);
        hit(ctx, bus, next, 0.03, 0.06, 7000);
      }
      next += stepDur;
      step++;
    }
  };
  tick();
  playing = { name, bus, timer: setInterval(tick, 30) };
}

function stop() {
  if (!playing) return;
  const { bus, timer } = playing;
  playing = null;
  clearInterval(timer);
  const ctx = getAudioContext();
  if (!ctx) return;
  bus.gain.cancelScheduledValues(ctx.currentTime);
  bus.gain.setValueAtTime(Math.max(bus.gain.value, 0.0001), ctx.currentTime);
  bus.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.4);
  setTimeout(() => bus.disconnect(), 600);
}

let unlocked = false;

function sync() {
  if (!unlocked) return;
  const target = enabled ? wanted : null;
  if (playing?.name === target) return;
  stop();
  if (target) begin(target);
}

/** Choose which tune should be playing (null = silence). `delayMs` lets a jingle finish first. */
export function setMusic(name: TrackName | null, delayMs = 0) {
  if (startTimer) clearTimeout(startTimer);
  startTimer = null;
  if (delayMs > 0 && name) {
    wanted = null;
    sync();
    startTimer = setTimeout(() => {
      wanted = name;
      sync();
    }, delayMs);
  } else {
    wanted = name;
    sync();
  }
}

export function configureMusic(on: boolean, vol: number) {
  enabled = on;
  volume = vol;
  if (out) out.gain.setTargetAtTime(vol * LEVEL, out.context.currentTime, 0.05);
  sync();
}

if (typeof window !== 'undefined') {
  // Browsers block audio until the player interacts with the page.
  const unlock = () => {
    if (unlocked) return;
    const ctx = getAudioContext();
    if (!ctx) return;
    unlocked = true;
    window.removeEventListener('pointerdown', unlock, true);
    window.removeEventListener('keydown', unlock, true);
    sync();
  };
  window.addEventListener('pointerdown', unlock, true);
  window.addEventListener('keydown', unlock, true);

  // Go quiet when the tab is hidden; pick back up when it returns.
  document.addEventListener('visibilitychange', () => {
    const ctx = out?.context as AudioContext | undefined;
    if (!ctx) return;
    if (document.hidden) void ctx.suspend();
    else void ctx.resume();
  });
}
