import { allowedTiles, createCity, nearestAllowedTile, newId } from '../../game/city';
import { focusCamera, gameStore, setEndingCamera, showToast } from '../../game/gameStore';
import { createStore, useStore } from '../../game/store';
import type { Building, CityState, Tile } from '../../game/types';
import type { StudioDraft } from '../artStudio';
import { getChapter } from '../chapters';
import { exportPlayer, loadHeart, loadHeartCity, persistFreshHeart, persistHeart } from '../save';
import { BLUEPRINTS, type BlueprintId } from '../projects';
import { earnedStickers, playLabel } from '../play';
import { getStory } from '../stories';
import {
  START_ENERGY,
  chapterCompletedCount,
  completeRound,
  currentChapter,
  isChapterOpen,
  switchChapter,
  findResponse,
  getNextStory,
  newHeartSave,
  reflectionBonus,
  resolveReactions,
  storyTile,
  supplementRound,
} from '../storyEngine';
import { chapterMode, engineOptions, teacherStore } from '../teacher';
import { validTrail } from '../trails';
import type { Emotion, HeartSave, Reaction, RoundDesign, RoundLog, Story, StoryResponse } from '../types';

export type Step = 'story' | 'emotion' | 'response' | 'placing' | 'design' | 'reflect' | 'done';

export interface RoundDraft {
  storyId: string;
  play: boolean;
  step: Step;
  emotion?: Emotion;
  intensity: 1 | 2 | 3 | 4 | 5;
  evidenceIdx?: number;
  hypothesisIdx?: number;
  candidateId?: string;
  decisionNote?: string;
  responseId?: string;
  placed?: Tile & { buildingId: string };
  design?: RoundDesign;
  reactionsDone: boolean;
  /** 모달 최소화 여부 (반응 말풍선을 보는 동안) */
  minimized: boolean;
  studioDraft?: StudioDraft;
  reflectionDraft?: string;
}

export interface ProjectDraft {
  projectId: string;
  slot: number;
  blueprint: BlueprintId;
  center: Tile;
  radius: number;
  tile?: Tile;
  error?: string;
  studioDraft?: StudioDraft;
}

export type Panel = null | 'diary' | 'gallery' | 'stickers' | 'tutorial' | 'ending' | 'chapters' | 'chapter-intro' | 'projects' | 'trail';

export interface HeartState {
  save: HeartSave | null;
  round: RoundDraft | null;
  panel: Panel;
  projectDraft: ProjectDraft | null;
  projectFocus: string | null;
  savedAt: number;
  energyFx: { id: number; amount: number } | null;
  /** 반응 후 새로 열린 사연(미리보기 마커) */
  previewUnlockId: string | null;
  saveWarn: boolean;
  storageError: boolean;
}

export const heartStore = createStore<HeartState>({
  save: null,
  round: null,
  panel: null,
  projectDraft: null,
  projectFocus: null,
  savedAt: 0,
  energyFx: null,
  previewUnlockId: null,
  saveWarn: false,
  storageError: false,
});

export function useHeart<U>(sel: (s: HeartState) => U): U {
  return useStore(heartStore, sel);
}

const patchRound = (p: Partial<RoundDraft>) =>
  heartStore.set((s) => (s.round ? { round: { ...s.round, ...p } } : {}));

function saveProgress(save: HeartSave, city: CityState, ...otherCities: CityState[]) {
  const result = persistHeart(save, city, ...otherCities);
  heartStore.set({ storageError: !result.ok, saveWarn: result.warn });
  return result;
}

// ---------------- 진입 / 종료 ----------------
/** 튜토리얼 → 챕터 소개 → 지도 순서로 첫 패널을 정한다 */
function firstPanel(save: HeartSave): Panel {
  if (!save.tutorialSeen) return 'tutorial';
  return (save.chapterIntroSeen ?? []).includes(currentChapter(save)) ? null : 'chapter-intro';
}

export function enterHeart(code: string, fresh: boolean): boolean {
  const existing = loadHeart(code);
  const save = fresh ? newHeartSave(code) : existing;
  if (!save) return false;
  const city = fresh ? createCity(currentChapter(save)) : loadHeartCity(save);
  if (fresh && !persistFreshHeart(save, city).ok) return false;
  gameStore.set({ mode: 'heart', city, tool: null, placing: null, screen: 'game', toast: null });
  setEndingCamera(false);
  heartStore.set({
    save,
    round: null,
    panel: firstPanel(save),
    projectDraft: null,
    projectFocus: null,
    previewUnlockId: null,
    energyFx: null,
    savedAt: 0,
    saveWarn: false,
    storageError: false,
  });
  refreshGuide();
  return true;
}

/** 다른 챕터로 이동: 지금 도시를 저장하고 그 챕터의 도시를 불러온다 */
export function goChapter(chapter: string): boolean {
  const { save, round, projectDraft } = heartStore.get();
  const city = gameStore.get().city;
  if (!save || !city || round || projectDraft) return false;
  if (!isChapterOpen(save, chapter, chapterMode())) return false;
  const next = switchChapter(save, chapter);
  const nextCity = loadHeartCity(next, chapter);
  if (!saveProgress(next, city, nextCity).ok) return false;
  gameStore.set({ city: nextCity, placing: null, toast: null });
  setEndingCamera(false);
  focusCamera(null);
  heartStore.set({ save: next, panel: firstPanel(next), previewUnlockId: null, projectFocus: null, energyFx: null });
  refreshGuide();
  return true;
}

export function finishChapterIntro() {
  const { save } = heartStore.get();
  const city = gameStore.get().city;
  if (!save || !city) return;
  const seen = new Set(save.chapterIntroSeen ?? []);
  seen.add(currentChapter(save));
  const next = { ...save, chapterIntroSeen: [...seen] };
  if (!saveProgress(next, city).ok) return false;
  heartStore.set({ save: next, panel: null });
  refreshGuide();
  return true;
}

export function leaveHeart() {
  heartStore.set({ save: null, round: null, panel: null, previewUnlockId: null, projectDraft: null, projectFocus: null });
  gameStore.set({ mode: null, city: null, placing: null, screen: 'menu', guide: null });
  setEndingCamera(false);
}

export function finishTutorial() {
  const { save } = heartStore.get();
  const city = gameStore.get().city;
  if (!save || !city) return;
  const next = { ...save, tutorialSeen: true };
  if (!saveProgress(next, city).ok) return;
  heartStore.set({ save: next, panel: firstPanel(next) });
}

export function currentStory() {
  const { save } = heartStore.get();
  return save ? getNextStory(save, engineOptions()) : null;
}

export function collectChapterStar() {
  const { save, round, panel, projectDraft } = heartStore.get();
  const city = gameStore.get().city;
  if (!save || !city || round || panel || projectDraft || teacherStore.get().settings.roundMode !== 'play') return;
  const chapter = currentChapter(save);
  if (save.foundStars?.includes(chapter)) return;
  const next = { ...save, foundStars: [...(save.foundStars ?? []), chapter] };
  if (!saveProgress(next, city).ok) {
    showToast('별 조각을 저장하지 못했어요. 한 번 더 눌러 주세요.');
    return;
  }
  heartStore.set({ save: next, savedAt: Date.now() });
  showToast('🌟 숨은 별 조각을 찾았어요!');
}

export function saveTrail(route: number[]): boolean {
  const { save, panel } = heartStore.get();
  const city = gameStore.get().city;
  if (!save || !city || panel !== 'trail' || teacherStore.get().settings.roundMode !== 'play') return false;
  const id = getChapter(currentChapter(save)).id;
  if (!validTrail(id, route)) return false;
  const next = { ...save, trailRoutes: { ...save.trailRoutes, [id]: [...route] } };
  if (!saveProgress(next, city).ok) return false;
  heartStore.set({ save: next, savedAt: Date.now() });
  return true;
}

export function refreshGuide() {
  const story = currentStory();
  const { save } = heartStore.get();
  if (!save) return;
  const play = teacherStore.get().settings.roundMode === 'play';
  if (!story) {
    gameStore.set({ guide: '이 동네의 이야기를 모두 들었어요. 프로젝트를 이어 하거나 다음 동네로 떠날 수 있어요.' });
    return;
  }
  const minCost = Math.min(...story.responses.map((r) => r.cost));
  if (!play && save.energy < minCost) {
    gameStore.set({ guide: '마음 에너지가 부족해요. 이전 주민 이야기를 돌아보며 성찰을 더 써 볼까요? (📔 마음 일기장)' });
    return;
  }
  if (chapterCompletedCount(save, currentChapter(save)) === 1 && !gameStore.get().city?.buildings.some((building) => building.project)) {
    gameStore.set({ guide: play ? '새로 꾸밀 곳이 열렸어요. 위에 있는 동네 꾸미기를 눌러요.' : '첫 번째 주민 의뢰가 열렸어요. 상단의 동네 프로젝트에서 살펴볼 수 있어요.' });
    return;
  }
  gameStore.set({
    guide: story.final
      ? '이제 내 공간을 만들어요. 지도에서 내 얼굴을 눌러요.'
      : `지도에서 ${story.resident.title}의 얼굴을 눌러요.`,
  });
}

// ---------------- 라운드 ----------------
export function openRound() {
  const story = currentStory();
  const { round, projectDraft, panel } = heartStore.get();
  if (!story || round || projectDraft || panel) return;
  const play = teacherStore.get().settings.roundMode === 'play';
  heartStore.set({
    round: { storyId: story.id, play, step: 'story', intensity: 3, reactionsDone: false, minimized: false },
    previewUnlockId: null,
  });
  focusCamera(storyTile(story, heartStore.get().save!));
}

/** 배치 전에는 라운드를 버리고 닫을 수 있다 */
export function closeRound() {
  const { round } = heartStore.get();
  if (!round || round.placed) return;
  heartStore.set({ round: null });
  gameStore.set({ placing: null });
  focusCamera(null);
}

export function goStep(step: Step) {
  patchRound({ step });
}

export function revisitDesign(reflectionDraft: string) {
  patchRound({ reflectionDraft, step: 'design' });
  heartStore.set({ storageError: false });
}

export function setStudioDraft(studioDraft: StudioDraft) {
  const round = heartStore.get().round;
  if (round && round.studioDraft !== studioDraft) patchRound({ studioDraft });
}

export function setEmotion(p: Partial<Pick<RoundDraft, 'emotion' | 'intensity' | 'evidenceIdx' | 'hypothesisIdx'>>) {
  patchRound(p);
}

export function setDecision(candidateId: string, decisionNote: string) {
  patchRound({ candidateId, decisionNote });
}

function showPlacement(story: Story, save: HeartSave, response: StoryResponse, play: boolean) {
  const center = storyTile(story, save);
  gameStore.set({
    placing: { center, radius: 4, buildType: response.buildType, label: play ? playLabel(story, response) : response.label },
    guide: play ? null : '표시된 후보지에서 이용 동선과 주변 시설을 고려해 배치하세요.',
  });
  focusCamera(center);
}

export function chooseResponse(responseId: string) {
  const { round, save } = heartStore.get();
  if (!round || !save || round.placed || (round.step !== 'response' && !(round.play && round.step === 'story'))) return;
  const story = getStory(round.storyId)!;
  const resp = findResponse(story, responseId);
  if (!resp) return;
  if (!round.play && ((resp.cost > save.energy && !story.final)
      || round.candidateId !== responseId || [...(round.decisionNote ?? '').trim()].length < 16)) return;
  patchRound({ responseId, step: 'placing', minimized: true });
  showPlacement(story, save, resp, round.play);
}

export function moveRoundBuilding() {
  const { save, round } = heartStore.get();
  if (!save || !round?.play || round.step !== 'reflect' || !round.placed || !round.responseId) return;
  const story = getStory(round.storyId);
  const response = story && findResponse(story, round.responseId);
  if (!story || !response) return;
  patchRound({ step: 'placing' });
  heartStore.set({ storageError: false });
  showPlacement(story, save, response, true);
}

export function cancelPlacing() {
  const { round } = heartStore.get();
  if (!round || round.step !== 'placing') return;
  if (round.placed) {
    patchRound({ step: 'reflect' });
    gameStore.set({ placing: null, guide: null });
    focusCamera(round.placed);
    return;
  }
  patchRound({ step: 'response', responseId: undefined, minimized: false });
  gameStore.set({ placing: null });
  refreshGuide();
}

export function placeAt(tile: Tile): boolean {
  const { round } = heartStore.get();
  const g = gameStore.get();
  if (!round || round.step !== 'placing' || !g.placing || !g.city) return false;
  const ok = allowedTiles(g.city, g.placing.center, g.placing.radius).has(`${tile.x},${tile.y}`);
  if (!ok) {
    gameStore.set({ guide: '반짝이는 칸 안에서만 놓을 수 있어요.' });
    return false;
  }
  if (round.placed) {
    const { buildingId } = round.placed;
    const buildings = g.city.buildings.map((building) => building.id === buildingId ? { ...building, ...tile } : building);
    gameStore.set({ city: { ...g.city, buildings }, placing: null, guide: null });
    patchRound({ placed: { ...tile, buildingId }, step: 'reflect' });
    focusCamera(tile);
    return true;
  }
  const story = getStory(round.storyId)!;
  const resp = findResponse(story, round.responseId!)!;
  const building: Building = {
    id: newId('h'),
    type: resp.buildType,
    x: tile.x,
    y: tile.y,
    heart: true,
    label: round.play ? playLabel(story, resp) : resp.label,
    art: { target: resp.designTarget, variant: resp.variant },
  };
  gameStore.set({ city: { ...g.city, buildings: [...g.city.buildings, building] }, placing: null, guide: null });
  patchRound({ placed: { ...tile, buildingId: building.id }, step: 'design', minimized: false });
  focusCamera(tile);
  return true;
}

/** 키보드·스위치 사용자용: 중심에서 가장 가까운 빈 자리에 놓기 */
export function placeNearest(): boolean {
  const g = gameStore.get();
  if (!g.placing || !g.city) return false;
  const { center, radius } = g.placing;
  const tile = nearestAllowedTile(g.city, center, radius);
  return !!tile && placeAt({ x: tile.x, y: tile.y });
}

function updateBuildingArt(buildingId: string, art: Building['art']) {
  const city = gameStore.get().city;
  if (!city) return;
  gameStore.set({
    city: {
      ...city,
      buildings: city.buildings.map((b) => (b.id === buildingId ? { ...b, art: { ...b.art, ...art } } : b)),
    },
  });
}

export function finishDesign(design: RoundDesign) {
  const { round } = heartStore.get();
  if (!round?.placed) return;
  updateBuildingArt(round.placed.buildingId, {
    tint: design.palette.slice(0, 3),
    texture: design.dataUrl || undefined,
  });
  patchRound({ design, step: 'reflect', reactionsDone: false, minimized: true });
  focusCamera({ x: round.placed.x, y: round.placed.y });
}

/** 현재 라운드에서 보여 줄 반응 (S08의 '@warm' 치환 포함) */
export function draftReactions(): Reaction[] {
  const { round, save } = heartStore.get();
  if (!round?.responseId || !save) return [];
  const resp = findResponse(getStory(round.storyId)!, round.responseId);
  return resp ? resolveReactions(save, resp) : [];
}

export function reactionsFinished() {
  const { round } = heartStore.get();
  if (!round) return;
  const resp = findResponse(getStory(round.storyId)!, round.responseId!);
  patchRound({ reactionsDone: true, minimized: false });
  if (resp?.unlocksStoryId) {
    heartStore.set({ previewUnlockId: resp.unlocksStoryId });
    gameStore.set({ guide: '어? 다른 이웃도 할 말이 있나 봐요.' });
  } else {
    gameStore.set({ guide: null });
  }
}

let fxSeq = 0;
export function saveRound(text = '', exportOnly = false): boolean {
  const { round, save } = heartStore.get();
  const city = gameStore.get().city;
  if (!round || round.step !== 'reflect' || !save || !city || !round.placed || !round.responseId) return false;
  if (!round.play && (!round.reactionsDone || !round.emotion || round.evidenceIdx === undefined || [...text.trim()].length < 30)) return false;
  const story = getStory(round.storyId);
  const response = story && findResponse(story, round.responseId);
  if (!story || !response) return false;
  const log: RoundLog = {
    storyId: story.id,
    play: round.play ? true : undefined,
    emotion: round.emotion,
    intensity: round.play ? undefined : round.intensity,
    evidenceIdx: round.evidenceIdx,
    hypothesisIdx: round.hypothesisIdx,
    decisionNote: round.decisionNote?.trim(),
    responseId: response.id,
    placedTile: { x: round.placed.x, y: round.placed.y },
    design: round.design ?? { palette: [], pattern: '', dataUrl: '' },
    reflection: text.trim(),
    createdAt: Date.now(),
  };
  const stickers = earnedStickers(save);
  const newSticker = !stickers.has(response.buildType);
  stickers.add(response.buildType);
  const next = completeRound({ ...save, stickers: [...stickers] }, log, story);
  if (exportOnly) {
    exportPlayer(next, city);
    return true;
  }
  const res = saveProgress(next, city);
  if (!res.ok) return false;
  fxSeq += 1;
  heartStore.set({
    save: next,
    round: null,
    previewUnlockId: null,
    savedAt: Date.now(),
    energyFx: round.play ? null : { id: fxSeq, amount: reflectionBonus(text) },
    panel: story.final ? 'ending' : null,
  });
  if (res.warn) showToast('⚠️ 저장 공간이 거의 찼어요(4MB). 기록 파일로 저장해 두세요.');
  else if (round.play) showToast(newSticker
    ? `⭐ ${BLUEPRINTS[response.buildType].name} 스티커를 얻었어요!`
    : `🎉 ${playLabel(story, response)} 완성!`);
  focusCamera(null);
  if (!story.final) refreshGuide();
  else gameStore.set({ guide: null });
  return true;
}

export function supplement(roundIdx: number, text: string): boolean {
  const { save } = heartStore.get();
  const city = gameStore.get().city;
  if (!save || !city) return false;
  const next = supplementRound(save, roundIdx, text);
  if (next === save) return false;
  if (!saveProgress(next, city).ok) return false;
  fxSeq += 1;
  heartStore.set({ save: next, savedAt: Date.now(), energyFx: { id: fxSeq, amount: 5 } });
  refreshGuide();
  return true;
}

export function openPanel(panel: Panel) {
  const { round, projectDraft } = heartStore.get();
  if (projectDraft || (round && panel !== null)) return;
  heartStore.set({ panel, storageError: false });
  if (panel === null) {
    setEndingCamera(false);
    refreshGuide();
  }
}

/** 지금 챕터만 처음부터 다시 (다른 챕터 기록은 그대로) */
export function restartChapter() {
  const { save } = heartStore.get();
  if (!save) return;
  const chapter = currentChapter(save);
  const inChapter = (id: string) => getStory(id)?.chapter === chapter;
  const next: HeartSave = {
    ...save,
    energy: START_ENERGY,
    stickers: [...earnedStickers(save)],
    rounds: save.rounds.filter((r) => !inChapter(r.storyId)),
    completed: save.completed.filter((id) => !inChapter(id)),
    unlocked: save.unlocked.filter((id) => !inChapter(id)),
  };
  const city = createCity(chapter);
  if (!saveProgress(next, city).ok) return;
  gameStore.set({ city, placing: null });
  setEndingCamera(false);
  focusCamera(null);
  heartStore.set({ save: next, round: null, panel: null, previewUnlockId: null });
  refreshGuide();
}

/** 현재 표시용 에너지 (배치 후 비용이 미리 차감된 값) */
export function displayEnergy(s: HeartState): number {
  if (!s.save) return 0;
  const r = s.round;
  if (r?.placed && r.responseId && !r.play) {
    const resp = findResponse(getStory(r.storyId)!, r.responseId);
    return Math.max(0, s.save.energy - (resp?.cost ?? 0));
  }
  return s.save.energy;
}
