import { createCity, isImageDataUrl, isValidCity } from '../game/city';
import { isRecord, lsCommit, lsGet, lsKeys, lsRemove, lsSet, readJson } from '../game/storage';
import type { CityState } from '../game/types';
import { EMOTIONS } from './emotions';
import { CHAPTERS } from './chapters';
import { STICKERS } from './play';
import { getStory } from './stories';
import { cityKeyFor, currentChapter } from './storyEngine';
import { validTrail } from './trails';
import type { HeartSave } from './types';

/**
 * 저장 규칙 (서버 전송 없음 · localStorage 전용)
 * - 학생 진행:   heartcity:v1:{playerCode}
 * - 학생 도시:   heartcity:v1:{playerCode}:city        (챕터 1, 구버전과 같은 키)
 *               heartcity:v1:{playerCode}:city:{C2~C10} (챕터 2~10)
 * - 학생 목록:   heartcity-index:v1
 */
export const SAVE_PREFIX = 'heartcity:v1:';
export const INDEX_KEY = 'heartcity-index:v1';
export const MAX_PLAYERS = 40;
export const WARN_BYTES = 4 * 1024 * 1024;

export function saveKey(code: string): string {
  return `${SAVE_PREFIX}${code}`;
}

const CODE_RE = /^[\p{L}\p{N}_-]{2,8}$/u;
export function validateCode(raw: string): string | null {
  const code = raw.trim();
  if ([...code].length < 2) return '별명은 2글자 이상으로 써 주세요.';
  if ([...code].length > 8) return '별명은 8글자까지 쓸 수 있어요.';
  if (!CODE_RE.test(code)) return '글자, 숫자, -, _ 만 쓸 수 있어요. (띄어쓰기 없이)';
  return null;
}

export interface PlayerEntry {
  code: string;
  updatedAt: number;
}

export function listPlayers(): PlayerEntry[] {
  const list = readJson<PlayerEntry[]>(INDEX_KEY);
  if (!Array.isArray(list)) return [];
  return list
    .filter((p) => p && typeof p.code === 'string' && lsGet(saveKey(p.code)) !== null)
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .slice(0, MAX_PLAYERS);
}

function updatedIndex(code: string) {
  const list = listPlayers().filter((p) => p.code !== code);
  list.unshift({ code, updatedAt: Date.now() });
  return JSON.stringify(list.slice(0, MAX_PLAYERS));
}

export function playerExists(code: string): boolean {
  return lsGet(saveKey(code)) !== null;
}

/** HeartSave 스키마 검증. 문제가 있으면 학생이 이해할 수 있는 문장을 돌려준다 */
export function validateHeartSave(o: unknown): string | null {
  if (!isRecord(o)) return '마음 도시 기록이 아니에요.';
  const s = o as Partial<HeartSave>;
  if (s.version !== 1) return '지원하지 않는 기록 버전이에요.';
  if (typeof s.playerCode !== 'string' || validateCode(s.playerCode)) return '기록 안의 별명이 올바르지 않아요.';
  if (typeof s.energy !== 'number' || !Number.isFinite(s.energy) || s.energy < 0) return '마음 에너지 값이 올바르지 않아요.';
  if (!Array.isArray(s.rounds) || !Array.isArray(s.unlocked) || !Array.isArray(s.completed)) return '기록의 일부가 빠져 있어요.';
  if (s.stickers !== undefined && (!Array.isArray(s.stickers) || !s.stickers.every((type) => STICKERS.includes(type)))) return '스티커 기록이 올바르지 않아요.';
  if (s.foundStars !== undefined && (!Array.isArray(s.foundStars) || !s.foundStars.every((id) => CHAPTERS.some((chapter) => chapter.id === id))
    || new Set(s.foundStars).size !== s.foundStars.length)) return '별 조각 기록이 올바르지 않아요.';
  if (s.trailRoutes !== undefined && (!isRecord(s.trailRoutes) || !Object.entries(s.trailRoutes).every(([id, route]) => {
    const chapter = CHAPTERS.find((item) => item.id === id);
    return chapter && validTrail(chapter.id, route);
  }))) return '길 잇기 기록이 올바르지 않아요.';
  if (![...s.unlocked, ...s.completed].every((id) => typeof id === 'string')) return '이야기 진행 기록이 손상되었어요.';
  if (s.chapter !== undefined && !CHAPTERS.some((c) => c.id === s.chapter)) return '알 수 없는 챕터 기록이 들어 있어요.';
  if (s.chapterIntroSeen !== undefined && (!Array.isArray(s.chapterIntroSeen) || !s.chapterIntroSeen.every((id) => typeof id === 'string'))) return '챕터 소개 기록이 올바르지 않아요.';
  if (s.energyByChapter !== undefined && (!isRecord(s.energyByChapter)
      || Object.values(s.energyByChapter).some((v) => typeof v !== 'number' || !Number.isFinite(v) || v < 0))) return '챕터별 마음 에너지 값이 올바르지 않아요.';
  const emotionKeys = EMOTIONS.map((e) => e.key as string);
  for (const r of s.rounds) {
    if (!r || typeof r !== 'object') return '라운드 기록이 손상되었어요.';
    if (!getStory(r.storyId)) return `알 수 없는 사연(${String(r.storyId)})이 들어 있어요.`;
    if ((!r.play || r.emotion !== undefined) && (!r.emotion || !emotionKeys.includes(r.emotion))) return '감정 기록이 올바르지 않아요.';
    if (r.play !== undefined && r.play !== true) return '놀이 기록이 올바르지 않아요.';
    if (r.hypothesisIdx !== undefined && ![0, 1, 2].includes(r.hypothesisIdx)) return '해석 가설 기록이 올바르지 않습니다.';
    if (r.decisionNote !== undefined && (typeof r.decisionNote !== 'string' || r.decisionNote.length > 360)) return '설계 판단 기록이 올바르지 않습니다.';
    if (typeof r.reflection !== 'string') return '성찰 기록이 올바르지 않아요.';
    if (!r.placedTile || !Number.isInteger(r.placedTile.x) || !Number.isInteger(r.placedTile.y)) return '건물 위치 기록이 올바르지 않아요.';
    if (!r.design || !Array.isArray(r.design.palette) || !r.design.palette.every((color) => typeof color === 'string')
        || typeof r.design.dataUrl !== 'string' || (r.design.reason !== undefined && typeof r.design.reason !== 'string')) return '작품 기록이 올바르지 않아요.';
    if (r.design.dataUrl && !isImageDataUrl(r.design.dataUrl)) return '작품 이미지 형식이 올바르지 않아요.';
    if (r.resolvedReactions !== undefined && (!Array.isArray(r.resolvedReactions) || !r.resolvedReactions.every((reaction) =>
      reaction && typeof reaction.residentId === 'string' && typeof reaction.text === 'string'
        && ['warm', 'mixed', 'cool'].includes(reaction.mood)))) return '주민 반응 기록이 올바르지 않아요.';
  }
  return null;
}

export function loadHeart(code: string): HeartSave | null {
  const s = readJson<HeartSave>(saveKey(code));
  return s && validateHeartSave(s) === null ? s : null;
}

/** 저장된 챕터 도시를 읽는다. 없으면 그 챕터의 기본 도시 */
export function loadHeartCity(save: HeartSave, chapter: string = currentChapter(save)): CityState {
  const c = readJson<CityState>(cityKeyFor(save.playerCode, chapter));
  return normalizeCity(c, chapter) ?? createCity(chapter);
}

/** 구버전 도시(챕터·테마 정보 없음)를 현재 형식으로 맞춘다 */
function normalizeCity(c: unknown, chapter: string): CityState | null {
  if (!isValidCity(c)) return null;
  const base = createCity(chapter);
  return { ...c, mode: 'heart', chapter, theme: c.theme ?? base.theme };
}

/** 이 학생의 모든 챕터 도시 (저장된 것만) */
export function loadAllCities(code: string): Record<string, CityState> {
  const out: Record<string, CityState> = {};
  for (const ch of CHAPTERS) {
    const c = normalizeCity(readJson<CityState>(cityKeyFor(code, ch.id)), ch.id);
    if (c) out[ch.id] = c;
  }
  return out;
}

export interface PersistResult {
  ok: boolean;
  bytes: number;
  warn: boolean;
}

/** 프로젝트 변경은 진행 기록과 독립적으로 도시 한 건에 저장한다. */
export function writeCity(save: HeartSave, city: CityState): boolean {
  const chapter = city.chapter ?? currentChapter(save);
  return lsSet(cityKeyFor(save.playerCode, chapter), serializeCity(city, chapter));
}

function serializeCity(city: CityState, chapter: string): string {
  return JSON.stringify({ ...city, mode: 'heart', chapter });
}

function persistProfile(save: HeartSave, cities: CityState[], replaceCities: boolean): PersistResult {
  const { playerCode } = save;
  const chapter = currentChapter(save);
  const entries = new Map<string, string | null>();
  if (replaceCities) {
    for (const key of lsKeys(`${saveKey(playerCode)}:`)) entries.set(key, null);
  }
  for (const city of cities) {
    const id = city.chapter ?? chapter;
    entries.set(cityKeyFor(playerCode, id), serializeCity(city, id));
  }
  entries.set(saveKey(playerCode), JSON.stringify({ ...save, cityStateRef: cityKeyFor(playerCode, chapter) }));
  entries.set(INDEX_KEY, updatedIndex(playerCode));
  const ok = lsCommit(entries);
  const bytes = storageUsage();
  return { ok, bytes, warn: bytes > WARN_BYTES };
}

export function persistHeart(save: HeartSave, ...cities: [CityState, ...CityState[]]): PersistResult {
  return persistProfile(save, cities, false);
}

export function persistFreshHeart(save: HeartSave, city: CityState): PersistResult {
  return persistProfile(save, [city], true);
}

/** 마음 도시 기록이 차지하는 대략적인 용량(byte, UTF-16 기준) */
export function storageUsage(): number {
  let total = 0;
  for (const k of [...lsKeys(SAVE_PREFIX), INDEX_KEY]) total += ((lsGet(k)?.length ?? 0) + k.length) * 2;
  return total;
}

export function deletePlayer(code: string) {
  lsRemove(saveKey(code));
  // 별명에는 ':'를 쓸 수 없으므로 다른 학생의 키와 섞이지 않는다
  for (const k of lsKeys(`${saveKey(code)}:`)) lsRemove(k);
  const list = listPlayers().filter((p) => p.code !== code);
  lsSet(INDEX_KEY, JSON.stringify(list));
}

export function clearAllPlayers() {
  for (const k of lsKeys(SAVE_PREFIX)) lsRemove(k);
  lsRemove(INDEX_KEY);
}

// ---------- 내보내기 / 가져오기 ----------
export interface HeartBundle {
  format: 'maeum-city';
  version: 1;
  exportedAt: number;
  heart: HeartSave;
  /** 현재 챕터 도시 (구버전 호환) */
  city: CityState;
  /** 다른 챕터의 도시. 일부 기존 파일은 현재 도시도 포함한다. */
  cities?: Record<string, CityState>;
}

export function makeBundle(save: HeartSave, city: CityState): HeartBundle {
  const chapter = city.chapter ?? currentChapter(save);
  const cities = loadAllCities(save.playerCode);
  delete cities[chapter];
  return { format: 'maeum-city', version: 1, exportedAt: Date.now(), heart: save, city, cities };
}

export function downloadText(filename: string, text: string, type = 'application/json') {
  const blob = new Blob([text], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function today(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}`;
}

export function exportPlayer(save: HeartSave, city: CityState) {
  downloadText(`마음도시_${save.playerCode}_${today()}.json`, JSON.stringify(makeBundle(save, city)));
}

export type ParseResult = { ok: true; bundle: HeartBundle } | { ok: false; error: string };

export function parseBundle(text: string): ParseResult {
  let o: unknown;
  try {
    o = JSON.parse(text);
  } catch {
    return { ok: false, error: '파일을 읽을 수 없어요. 마음 도시에서 저장한 .json 파일이 맞는지 확인해 주세요.' };
  }
  if (!isRecord(o) || o.format !== 'maeum-city') {
    return { ok: false, error: '마음 도시 기록 파일이 아니에요. "내 기록 파일로 저장"으로 만든 파일을 골라 주세요.' };
  }
  const b = o as unknown as HeartBundle;
  if (b.version !== 1) return { ok: false, error: '지원하지 않는 기록 버전이에요.' };
  const err = validateHeartSave(b.heart);
  if (err) return { ok: false, error: err };
  if (!isValidCity(b.city)) return { ok: false, error: '도시 기록이 손상되었어요.' };
  if (b.cities !== undefined) {
    if (!isRecord(b.cities)) return { ok: false, error: '도시 기록이 손상되었어요.' };
    for (const [id, c] of Object.entries(b.cities)) {
      if (!CHAPTERS.some((ch) => ch.id === id) || !isValidCity(c)) return { ok: false, error: '챕터 도시 기록이 손상되었어요.' };
    }
  }
  return { ok: true, bundle: { ...b, heart: { ...b.heart, cityStateRef: cityKeyFor(b.heart.playerCode, currentChapter(b.heart)) } } };
}

export function importBundle(b: HeartBundle): PersistResult {
  const chapter = currentChapter(b.heart);
  const others = Object.entries(b.cities ?? {}).filter(([id]) => id !== chapter);
  const current = b.cities?.[chapter] ?? b.city;
  return persistProfile(b.heart, [...others.map(([id, city]) => ({ ...city, chapter: id })), { ...current, chapter }], true);
}

/** 교사용: 이 기기의 모든 학생 기록 묶음 */
export function exportAllPlayers(): number {
  const players = listPlayers();
  const bundles: HeartBundle[] = [];
  for (const p of players) {
    const s = loadHeart(p.code);
    if (s) bundles.push(makeBundle(s, loadHeartCity(s)));
  }
  downloadText(
    `마음도시_기기전체_${today()}.json`,
    JSON.stringify({ format: 'maeum-city-batch', version: 1, exportedAt: Date.now(), players: bundles }),
  );
  return bundles.length;
}
