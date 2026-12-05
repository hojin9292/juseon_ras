import { MAP_H, MAP_W } from '../game/city';
import { CHAPTERS, DEFAULT_CHAPTER } from './chapters';
import { STORIES, finalStoryOf, getStory } from './stories';
import type { EngineOptions, HeartSave, Mood, Reaction, RoundLog, Story, StoryResponse } from './types';

export const START_ENERGY = 30;
export const SUPPLEMENT_BONUS = 5;
export const DEFAULT_MAX_STORIES = 7;

/** 챕터별 도시 저장 키. 챕터 1은 구버전과 같은 키를 쓴다 */
export function cityKeyFor(code: string, chapter: string = DEFAULT_CHAPTER): string {
  return chapter === DEFAULT_CHAPTER ? `heartcity:v1:${code}:city` : `heartcity:v1:${code}:city:${chapter}`;
}

export function newHeartSave(playerCode: string): HeartSave {
  return {
    version: 1,
    playerCode,
    energy: START_ENERGY,
    rounds: [],
    unlocked: [],
    completed: [],
    cityStateRef: cityKeyFor(playerCode),
    chapter: DEFAULT_CHAPTER,
  };
}

// ---------------- 챕터 ----------------
export function currentChapter(save: HeartSave): string {
  return save.chapter && CHAPTERS.some((c) => c.id === save.chapter) ? save.chapter : DEFAULT_CHAPTER;
}

function chapterFor(save: HeartSave, opts: EngineOptions): string {
  return opts.chapter ?? currentChapter(save);
}

const storyChapter = (id: string) => getStory(id)?.chapter;

/** 그 챕터에서 진행한 라운드 */
export function chapterRounds(save: HeartSave, chapter: string = currentChapter(save)): RoundLog[] {
  return save.rounds.filter((r) => storyChapter(r.storyId) === chapter);
}

/** 챕터 완료 = 그 챕터의 마지막 사연을 마쳤다 */
export function isChapterDone(save: HeartSave, chapter: string): boolean {
  const final = finalStoryOf(chapter);
  return !!final && save.completed.includes(final.id);
}

export type ChapterMode = 'sequential' | 'open';

/** 순서대로 모드: 앞 챕터를 마쳐야 다음 챕터가 열린다 */
export function isChapterOpen(save: HeartSave, chapter: string, mode: ChapterMode = 'sequential'): boolean {
  const idx = CHAPTERS.findIndex((c) => c.id === chapter);
  if (idx < 0) return false;
  if (mode === 'open' || idx === 0) return true;
  return isChapterDone(save, CHAPTERS[idx - 1].id);
}

export function nextChapterId(chapter: string): string | null {
  const idx = CHAPTERS.findIndex((c) => c.id === chapter);
  return idx >= 0 && idx < CHAPTERS.length - 1 ? CHAPTERS[idx + 1].id : null;
}

export function allChaptersDone(save: HeartSave): boolean {
  return CHAPTERS.every((c) => isChapterDone(save, c.id));
}

/** 챕터 이동: 에너지는 챕터별로 따로 쌓인다 (새 챕터는 30에서 시작) */
export function switchChapter(save: HeartSave, chapter: string): HeartSave {
  const from = currentChapter(save);
  if (from === chapter) return save;
  const energyByChapter = { ...(save.energyByChapter ?? {}), [from]: save.energy };
  return {
    ...save,
    chapter,
    energy: energyByChapter[chapter] ?? START_ENERGY,
    energyByChapter,
    cityStateRef: cityKeyFor(save.playerCode, chapter),
  };
}

/** 성찰 길이에 따른 에너지 보상: 30자 이상 +15, 10자 이상 +10 (공백 제외 전후) */
export function reflectionBonus(text: string): number {
  const n = [...text.trim()].length;
  if (n >= 30) return 15;
  if (n >= 10) return 10;
  return 0;
}

function enabledFilter(opts: EngineOptions) {
  // 교사가 고른 목록이 있어도 챕터 마지막 사연은 늘 포함
  const enabled = opts.enabled ? new Set(opts.enabled) : null;
  return (s: Story) => !!s.final || !enabled || enabled.has(s.id);
}

/** 지금 진행 가능한(마지막 사연 제외) 사연 후보 */
export function availableStories(save: HeartSave, opts: EngineOptions = {}): Story[] {
  const isEnabled = enabledFilter(opts);
  const chapter = chapterFor(save, opts);
  return STORIES.filter(
    (s) =>
      s.chapter === chapter &&
      !s.final &&
      isEnabled(s) &&
      !save.completed.includes(s.id) &&
      (!s.locked || save.unlocked.includes(s.id)),
  );
}

/**
 * 다음 사연 고르기 (현재 챕터 안에서)
 * 1) 미완료 & (locked가 아니거나 unlocked에 포함)
 * 2) 챕터 마지막 사연은 나머지가 모두 완료됐거나 진행한 사연 수가 maxStories(기본 7) 이상일 때만
 * 3) 막 unlock된 사연을 바로 다음으로 우선, 그 외는 order 오름차순
 */
function nonFinalDoneIn(save: HeartSave, chapter: string): number {
  return save.completed.filter((id) => {
    const s = getStory(id);
    return s && !s.final && s.chapter === chapter;
  }).length;
}

export function getNextStory(save: HeartSave, opts: EngineOptions = {}): Story | null {
  const maxStories = opts.maxStories ?? DEFAULT_MAX_STORIES;
  const chapter = chapterFor(save, opts);
  const final = finalStoryOf(chapter);
  if (final && save.completed.includes(final.id)) return null;
  const nonFinalDone = nonFinalDoneIn(save, chapter);
  const candidates = availableStories(save, opts);
  if (candidates.length === 0 || nonFinalDone >= maxStories) {
    return final ?? null;
  }
  for (let i = save.unlocked.length - 1; i >= 0; i--) {
    const c = candidates.find((s) => s.id === save.unlocked[i]);
    if (c) return c;
  }
  return [...candidates].sort((a, b) => a.order - b.order)[0];
}

/** 이번 챕터에서 예상되는 전체 사연 수 (HUD "들어 준 이야기 n / m") */
export function expectedTotal(save: HeartSave, opts: EngineOptions = {}): number {
  const maxStories = opts.maxStories ?? DEFAULT_MAX_STORIES;
  const chapter = chapterFor(save, opts);
  if (isChapterDone(save, chapter)) return chapterCompletedCount(save, chapter);
  const nonFinalDone = nonFinalDoneIn(save, chapter);
  const remaining = availableStories(save, opts).length;
  return nonFinalDone + Math.max(0, Math.min(remaining, maxStories - nonFinalDone)) + 1;
}

/** 이번 챕터에서 들어 준 이야기 수 */
export function chapterCompletedCount(save: HeartSave, chapter: string = currentChapter(save)): number {
  return save.completed.filter((id) => storyChapter(id) === chapter).length;
}

export function findResponse(story: Story, responseId: string): StoryResponse | undefined {
  return story.responses.find((r) => r.id === responseId);
}

/** '@warm' 자리표시를 같은 챕터에서 warm 반응을 보인 주민 1명으로 바꾼다 (챕터 마지막 사연) */
export function resolveReactions(save: HeartSave, response: StoryResponse): Reaction[] {
  const rounds = chapterRounds(save);
  return response.reactions.map((r) => {
    if (r.residentId !== '@warm') return r;
    let who = 'neighbor';
    for (let i = rounds.length - 1; i >= 0 && who === 'neighbor'; i--) {
      const reacts = roundReactions(rounds[i]);
      const warm = reacts.find((x) => x.mood === 'warm' && !/^me\d?$/.test(x.residentId) && x.residentId !== 'neighbor' && !x.residentId.startsWith('@'));
      if (warm) who = warm.residentId;
    }
    return { ...r, residentId: who };
  });
}

export function roundReactions(log: RoundLog): Reaction[] {
  if (log.resolvedReactions) return log.resolvedReactions;
  const story = getStory(log.storyId);
  const resp = story && findResponse(story, log.responseId);
  return resp ? resp.reactions : [];
}

const MOOD_SCORE: Record<Mood, number> = { warm: 1, mixed: 0, cool: -1 };

/** 한 라운드의 mood 점수 (-1, 0, +1). 여러 주민 반응은 합산 후 부호만 쓴다. */
export function roundMoodScore(log: RoundLog): number {
  const sum = roundReactions(log).reduce((acc, r) => acc + MOOD_SCORE[r.mood], 0);
  return Math.sign(sum);
}

export interface Weather {
  key: 'sunny' | 'partly' | 'cloudy' | 'rain';
  icon: string;
  label: string;
}

/** 이번 챕터 최근 3개 라운드의 mood 합계로 도시 마음 날씨를 정한다 (숫자는 화면에 노출하지 않음) */
export function getWeather(save: HeartSave, chapter: string = currentChapter(save)): Weather {
  const sum = chapterRounds(save, chapter).slice(-3).reduce((acc, r) => acc + roundMoodScore(r), 0);
  if (sum >= 2) return { key: 'sunny', icon: '☀️', label: '맑음' };
  if (sum === 1) return { key: 'partly', icon: '🌤', label: '구름 조금' };
  if (sum === 0) return { key: 'cloudy', icon: '⛅', label: '흐림' };
  return { key: 'rain', icon: '🌧', label: '비' };
}

/** 라운드 완료: rounds·completed 추가, 에너지 갱신, unlocksStoryId 처리 (순수 함수) */
export function completeRound(save: HeartSave, log: RoundLog, story: Story): HeartSave {
  const resp = findResponse(story, log.responseId);
  if (!resp) throw new Error(`응답 ${log.responseId}을(를) 사연 ${story.id}에서 찾을 수 없어요.`);
  const finalLog: RoundLog = {
    ...log,
    resolvedReactions: log.resolvedReactions ?? (resp.reactions.some((r) => r.residentId.startsWith('@')) ? resolveReactions(save, resp) : undefined),
  };
  const unlocked =
    resp.unlocksStoryId && !save.unlocked.includes(resp.unlocksStoryId)
      ? [...save.unlocked, resp.unlocksStoryId]
      : save.unlocked;
  return {
    ...save,
    energy: log.play ? save.energy : Math.max(0, save.energy - resp.cost + reflectionBonus(log.reflection)),
    rounds: [...save.rounds, finalLog],
    completed: save.completed.includes(story.id) ? save.completed : [...save.completed, story.id],
    unlocked,
  };
}

/** 마음 일기장: 기존 성찰에 한 줄 덧붙이기 (+5, 라운드당 1회) */
export function supplementRound(save: HeartSave, roundIdx: number, text: string): HeartSave {
  const r = save.rounds[roundIdx];
  if (!r || r.play || r.supplement || text.trim().length < 5) return save;
  const rounds = save.rounds.map((x, i) => (i === roundIdx ? { ...x, supplement: text.trim() } : x));
  return { ...save, rounds, energy: save.energy + SUPPLEMENT_BONUS };
}

export function canSupplementAny(save: HeartSave): boolean {
  return save.rounds.some((r) => !r.play && !r.supplement);
}

/** 사연 주인공 마커 위치. auto면 이 사연을 연 라운드의 배치 위치 옆 */
export function storyTile(story: Story, save: HeartSave): { x: number; y: number } {
  if (story.tileHint !== 'auto') return story.tileHint;
  const opener = save.rounds.find((r) => {
    const s = getStory(r.storyId);
    return s && findResponse(s, r.responseId)?.unlocksStoryId === story.id;
  });
  const base = opener?.placedTile ?? { x: 12, y: 3 };
  return {
    x: Math.max(0, Math.min(MAP_W - 1, base.x + 1)),
    y: Math.max(0, Math.min(MAP_H - 1, base.y + (base.y > 1 ? -1 : 1))),
  };
}

export function minAffordableCost(story: Story): number {
  return Math.min(...story.responses.map((r) => r.cost));
}
