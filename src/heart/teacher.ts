import { createStore, useStore } from '../game/store';
import { lsSet, readJson } from '../game/storage';
import { STORIES } from './stories';
import { DEFAULT_MAX_STORIES, type ChapterMode } from './storyEngine';
import type { EngineOptions } from './types';

export const TEACHER_KEY = 'heartcity-admin:v1';

export type Preset = '45' | '90' | 'free' | 'custom';

export interface TeacherSettings {
  pinHash?: string;
  enabled: string[];
  /** 챕터마다 마지막 사연 전까지 진행할 최대 사연 수 */
  maxStories: number;
  preset: Preset;
  roundMode: 'play' | 'study';
  /** 챕터 열기 방식: 순서대로 / 모두 열기 */
  chapterMode: ChapterMode;
  /** 이 설정을 저장할 때 존재하던 사연 id (새로 추가된 사연은 자동으로 켠다) */
  knownIds?: string[];
}

const ALL_IDS = STORIES.filter((s) => !s.final).map((s) => s.id);

export const PRESETS: Record<Exclude<Preset, 'custom'>, { label: string; desc: string; enabled: string[]; maxStories: number }> = {
  '45': { label: '45분 · 챕터당 3사연', desc: '챕터마다 사연 3개 + 마지막 사연(나)', enabled: ALL_IDS, maxStories: 3 },
  '90': { label: '90분 · 챕터 전체', desc: '챕터의 모든 사연 + 마지막 사연', enabled: ALL_IDS, maxStories: 7 },
  free: { label: '자유 탐색', desc: '열린 사연을 모두 들은 뒤 마지막 사연', enabled: ALL_IDS, maxStories: 99 },
};

function load(): TeacherSettings {
  const s = readJson<Partial<TeacherSettings>>(TEACHER_KEY);
  // 구버전 설정(챕터 1만 있던 때)에는 knownIds가 없다 → 그때 있던 사연은 S01~S08
  const known = Array.isArray(s?.knownIds) ? s!.knownIds : ALL_IDS.filter((id) => /^S0\d$/.test(id));
  const enabled = Array.isArray(s?.enabled)
    ? [...s!.enabled.filter((id) => ALL_IDS.includes(id)), ...ALL_IDS.filter((id) => !known.includes(id))]
    : ALL_IDS;
  return {
    pinHash: typeof s?.pinHash === 'string' ? s.pinHash : undefined,
    enabled: ALL_IDS.filter((id) => enabled.includes(id)),
    maxStories: typeof s?.maxStories === 'number' ? s.maxStories : DEFAULT_MAX_STORIES,
    preset: (s?.preset as Preset) ?? '90',
    roundMode: s?.roundMode === 'study' ? 'study' : 'play',
    chapterMode: s?.chapterMode === 'open' ? 'open' : 'sequential',
    knownIds: ALL_IDS,
  };
}

export const teacherStore = createStore<{ settings: TeacherSettings }>({ settings: load() });

export function useTeacherSettings(): TeacherSettings {
  return useStore(teacherStore, (s) => s.settings);
}

export function saveTeacherSettings(patch: Partial<TeacherSettings>) {
  const settings = { ...teacherStore.get().settings, ...patch, knownIds: ALL_IDS };
  teacherStore.set({ settings });
  lsSet(TEACHER_KEY, JSON.stringify(settings));
}

export function engineOptions(): EngineOptions {
  const s = teacherStore.get().settings;
  return { enabled: s.enabled, maxStories: s.maxStories };
}

export function chapterMode(): ChapterMode {
  return teacherStore.get().settings.chapterMode;
}

/** PIN 해시 (SHA-256, 지원 안 되는 환경은 FNV-1a 대체). PIN 원문은 저장하지 않는다 */
export async function hashPin(pin: string): Promise<string> {
  const text = `maeum-city:${pin}`;
  try {
    if (window.crypto?.subtle) {
      const buf = await window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
      return 'sha256:' + Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
    }
  } catch {
    /* 대체 해시 사용 */
  }
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return 'fnv:' + (h >>> 0).toString(16);
}

export function isPinValid(pin: string): boolean {
  return /^\d{4}$/.test(pin);
}
