import { createStore, useStore } from '../game/store';
import { lsSet, readJson } from '../game/storage';
import { STORIES } from './stories';
import { DEFAULT_MAX_STORIES } from './storyEngine';
import type { EngineOptions } from './types';

export const TEACHER_KEY = 'heartcity-admin:v1';

export type Preset = '45' | '90' | 'free' | 'custom';

export interface TeacherSettings {
  pinHash?: string;
  enabled: string[];
  maxStories: number;
  preset: Preset;
}

const ALL_IDS = STORIES.filter((s) => !s.final).map((s) => s.id);

export const PRESETS: Record<Exclude<Preset, 'custom'>, { label: string; desc: string; enabled: string[]; maxStories: number }> = {
  '45': { label: '45분 · 4사연', desc: '사연 4개 + 마지막 사연(나)', enabled: ALL_IDS, maxStories: 4 },
  '90': { label: '90분 · 전체', desc: '모든 사연 (최대 7개) + 마지막 사연', enabled: ALL_IDS, maxStories: 7 },
  free: { label: '자유 탐색', desc: '열린 사연을 모두 들은 뒤 마지막 사연', enabled: ALL_IDS, maxStories: 99 },
};

function load(): TeacherSettings {
  const s = readJson<Partial<TeacherSettings>>(TEACHER_KEY);
  return {
    pinHash: typeof s?.pinHash === 'string' ? s.pinHash : undefined,
    enabled: Array.isArray(s?.enabled) ? s!.enabled.filter((id) => ALL_IDS.includes(id)) : ALL_IDS,
    maxStories: typeof s?.maxStories === 'number' ? s.maxStories : DEFAULT_MAX_STORIES,
    preset: (s?.preset as Preset) ?? '90',
  };
}

export const teacherStore = createStore<{ settings: TeacherSettings }>({ settings: load() });

export function useTeacherSettings(): TeacherSettings {
  return useStore(teacherStore, (s) => s.settings);
}

export function saveTeacherSettings(patch: Partial<TeacherSettings>) {
  const settings = { ...teacherStore.get().settings, ...patch };
  teacherStore.set({ settings });
  lsSet(TEACHER_KEY, JSON.stringify(settings));
}

export function engineOptions(): EngineOptions {
  const s = teacherStore.get().settings;
  return { enabled: s.enabled, maxStories: s.maxStories };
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
