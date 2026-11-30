import { createCity, tickMonth, sewageComplaint } from './city';
import { createStore } from './store';
import { lsSet, readJson } from './storage';
import type { CityState, GameMode, Tile } from './types';

export const ECONOMY_SAVE_KEY = 'seoulcity:v3:economy';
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
  running: boolean;
  speed: 1 | 2;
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
  running: false,
  speed: 1,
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

export function loadEconomyCity(): CityState {
  const c = readJson<CityState>(ECONOMY_SAVE_KEY);
  if (isValidCity(c)) return { ...c, mode: 'economy' };
  return createCity('economy');
}

export function saveEconomyCity(city: CityState) {
  lsSet(ECONOMY_SAVE_KEY, JSON.stringify(city));
}

export function hasEconomySave(): boolean {
  return isValidCity(readJson<CityState>(ECONOMY_SAVE_KEY));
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

/** 경제 모드 게임 시간 루프. heart 모드에서는 running=false로 멈춘다. */
let timer: number | null = null;
let tickCount = 0;
let lastComplaintMonth = -99;
export function startTicker() {
  if (timer !== null) return;
  timer = window.setInterval(() => {
    const s = gameStore.get();
    if (s.mode !== 'economy' || !s.running || !s.city || s.screen !== 'game') return;
    // 2배속이면 매 틱마다, 1배속이면 두 틱에 한 번
    tickCount += 1;
    if (s.speed === 1 && tickCount % 2 === 1) return;
    const next = tickMonth(s.city);
    gameStore.set({ city: next });
    if (sewageComplaint(next) && next.month - lastComplaintMonth >= 4) {
      lastComplaintMonth = next.month;
      showToast('⚠️ 주의 · 주민 민원 · 하수 처리장');
      gameStore.set({ guide: '하수 처리장 근처 주민들이 냄새 때문에 불편하대요.' });
    }
    if (next.month % 3 === 0) saveEconomyCity(next);
  }, 1000);
}
