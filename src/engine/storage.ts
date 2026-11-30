import { emptyByOp, newProfile, type Profile } from './rewards';
import type { CharacterId, Difficulty, LangFocus, OpChoice } from './types';

export interface Settings {
  sound: boolean;
  music: boolean;
  volume: number; // 0..1
  showExplanations: boolean;
  roundTimer: number | null; // seconds, null = off
  winSteps: number;
  challengeSeconds: number;
  practiceLength: number;
  operation: OpChoice;
  difficulty: Difficulty;
  langFocus: LangFocus;
  players: { name: string; character: CharacterId }[];
}

export const DEFAULT_SETTINGS: Settings = {
  sound: true,
  music: true,
  volume: 0.7,
  showExplanations: true,
  roundTimer: null,
  winSteps: 5,
  challengeSeconds: 90,
  practiceLength: 10,
  operation: 'add',
  difficulty: 'beginner',
  langFocus: 'both',
  players: [
    { name: 'Player 1', character: 'zuzu' },
    { name: 'Player 2', character: 'bloop' },
  ],
};

const SETTINGS_KEY = 'mtow.settings.v1';
const PROFILES_KEY = 'mtow.profiles.v1';

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage full or blocked (private mode) — the game still works, it just won't remember.
  }
}

export function loadSettings(): Settings {
  const s = read<Partial<Settings>>(SETTINGS_KEY, {});
  return { ...DEFAULT_SETTINGS, ...s, players: s.players?.length === 2 ? s.players : DEFAULT_SETTINGS.players };
}

export function saveSettings(s: Settings) {
  write(SETTINGS_KEY, s);
}

/** Profiles keyed by lower-cased, trimmed player name. */
export type ProfileMap = Record<string, Profile>;

export const profileKey = (name: string) => name.trim().toLowerCase() || 'player';

export function loadProfiles(): ProfileMap {
  return read<ProfileMap>(PROFILES_KEY, {});
}

export function saveProfiles(p: ProfileMap) {
  write(PROFILES_KEY, p);
}

export function getProfile(map: ProfileMap, name: string): Profile {
  const existing = map[profileKey(name)];
  // Older saves only tracked maths, so fill in any subjects they are missing.
  return existing
    ? { ...newProfile(name), ...existing, byOp: { ...emptyByOp(), ...existing.byOp } }
    : newProfile(name.trim() || 'Player');
}

export function clearProgress() {
  try {
    localStorage.removeItem(PROFILES_KEY);
  } catch {
    /* ignore */
  }
}
