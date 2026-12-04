import { createStore } from './store';
import { lsSet, readJson } from './storage';
import type { CityState, GameMode, Tile } from './types';

export const PREFS_KEY = 'seoulcity:prefs';

export type Screen = 'menu' | 'heart-start' | 'game' | 'teacher';

export interface Placing {
  center: Tile;
  radius: number;
  buildType: string;
  label: string;
}

export interface CameraState {
  focus: Tile | null;
  ending: boolean;
  seq: number;
}

export interface GameState {
  screen: Screen;
  mode: GameMode | null;
  city: CityState | null;
  tool: string | null;
  toast: { id: number; text: string } | null;
  guide: string | null;
  placing: Placing | null;
  camera: CameraState;
  reducedMotion: boolean;
}

function loadPrefs(): { reducedMotion: boolean } {
  const p = readJson<{ reducedMotion?: boolean }>(PREFS_KEY);
  const media =
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false;
  return { reducedMotion: p?.reducedMotion ?? media };
}

export const gameStore = createStore<GameState>({
  screen: 'menu',
  mode: null,
  city: null,
  tool: null,
  toast: null,
  guide: null,
  placing: null,
  camera: { focus: null, ending: false, seq: 0 },
  reducedMotion: loadPrefs().reducedMotion,
});

export function setReducedMotion(v: boolean) {
  gameStore.set({ reducedMotion: v });
  lsSet(PREFS_KEY, JSON.stringify({ reducedMotion: v }));
}

export function isValidCity(c: unknown): c is CityState {
  if (!c || typeof c !== 'object') return false;
  const o = c as Partial<CityState>;
  return (
    o.version === 3 &&
    typeof o.width === 'number' &&
    typeof o.height === 'number' &&
    Array.isArray(o.tiles) &&
    o.tiles.length === o.width * o.height &&
    Array.isArray(o.buildings)
  );
}

let toastSeq = 0;
export function showToast(text: string) {
  toastSeq += 1;
  gameStore.set({ toast: { id: toastSeq, text } });
}

export function focusCamera(tile: Tile | null) {
  gameStore.set((s) => ({ camera: { ...s.camera, focus: tile, seq: s.camera.seq + 1 } }));
}

export function setEndingCamera(ending: boolean) {
  gameStore.set((s) => ({ camera: { focus: null, ending, seq: s.camera.seq + 1 } }));
}

