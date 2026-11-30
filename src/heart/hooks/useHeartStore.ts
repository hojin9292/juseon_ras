import { allowedTiles, createCity, newId } from '../../game/city';
import { focusCamera, gameStore, setEndingCamera, showToast } from '../../game/gameStore';
import { createStore, useStore } from '../../game/store';
import type { Building, Tile } from '../../game/types';
import type { StudioDraft } from '../artStudio';
import { loadHeart, loadHeartCity, persistHeart } from '../save';
import { getStory } from '../stories';
import {
  completeRound,
  findResponse,
  getNextStory,
  newHeartSave,
  reflectionBonus,
  resolveReactions,
  storyTile,
  supplementRound,
} from '../storyEngine';
import { engineOptions } from '../teacher';
import type { Emotion, HeartSave, Reaction, RoundDesign, RoundLog } from '../types';

export type Step = 'story' | 'emotion' | 'response' | 'placing' | 'design' | 'reflect' | 'done';

export interface RoundDraft {
  storyId: string;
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
}

export type Panel = null | 'diary' | 'gallery' | 'tutorial' | 'ending';

export interface HeartState {
  save: HeartSave | null;
  round: RoundDraft | null;
  panel: Panel;
  savedAt: number;
  energyFx: { id: number; amount: number } | null;
  /** 반응 후 새로 열린 사연(미리보기 마커) */
  previewUnlockId: string | null;
  saveWarn: boolean;
}

export const heartStore = createStore<HeartState>({
  save: null,
  round: null,
  panel: null,
  savedAt: 0,
  energyFx: null,
  previewUnlockId: null,
  saveWarn: false,
});

export function useHeart<U>(sel: (s: HeartState) => U): U {
  return useStore(heartStore, sel);
}

const patchRound = (p: Partial<RoundDraft>) =>
  heartStore.set((s) => (s.round ? { round: { ...s.round, ...p } } : {}));

// ---------------- 진입 / 종료 ----------------
export function enterHeart(code: string, fresh: boolean): boolean {
  const existing = loadHeart(code);
  const save = fresh || !existing ? newHeartSave(code) : existing;
  const city = fresh || !existing ? createCity('heart') : loadHeartCity(save);
  if (fresh || !existing) persistHeart(save, city);
  gameStore.set({ mode: 'heart', city, running: false, tool: null, placing: null, screen: 'game', toast: null });
  setEndingCamera(false);
  heartStore.set({
    save,
    round: null,
    panel: save.tutorialSeen ? null : 'tutorial',
    previewUnlockId: null,
    energyFx: null,
  });
  refreshGuide();
  return true;
}

export function leaveHeart() {
  heartStore.set({ save: null, round: null, panel: null, previewUnlockId: null });
  gameStore.set({ mode: null, city: null, placing: null, screen: 'menu', guide: null });
  setEndingCamera(false);
}

export function finishTutorial() {
  const { save } = heartStore.get();
  const city = gameStore.get().city;
  if (!save || !city) return;
  const next = { ...save, tutorialSeen: true };
  persistHeart(next, city);
  heartStore.set({ save: next, panel: null });
}

export function currentStory() {
  const { save } = heartStore.get();
  return save ? getNextStory(save, engineOptions()) : null;
}

export function refreshGuide() {
  const story = currentStory();
  const { save } = heartStore.get();
  if (!save) return;
  if (!story) {
    gameStore.set({ guide: '모든 이야기를 들어 주었어요. 마음 일기장과 갤러리를 둘러보세요.' });
    return;
  }
  const minCost = Math.min(...story.responses.map((r) => r.cost));
  if (save.energy < minCost) {
    gameStore.set({ guide: '마음 에너지가 부족해요. 이전 주민 이야기를 돌아보며 성찰을 더 써 볼까요? (📔 마음 일기장)' });
    return;
  }
  gameStore.set({
    guide: story.final
      ? '마지막 과제는 나를 위한 공간입니다. 지도에서 증언을 열 수 있습니다.'
      : `${story.resident.title}의 증언이 지도에 표시되어 있습니다.`,
  });
}

// ---------------- 라운드 ----------------
export function openRound() {
  const story = currentStory();
  if (!story || heartStore.get().round) return;
  heartStore.set({
    round: { storyId: story.id, step: 'story', intensity: 3, reactionsDone: false, minimized: false },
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

export function chooseResponse(responseId: string) {
  const { round, save } = heartStore.get();
  if (!round || !save || round.placed) return;
  const story = getStory(round.storyId)!;
  const resp = findResponse(story, responseId);
  if (!resp || (resp.cost > save.energy && !story.final)) return;
  if (round.candidateId !== responseId || [...(round.decisionNote ?? "").trim()].length < 16) return;
  patchRound({ responseId, step: 'placing', minimized: true });
  gameStore.set({
    placing: { center: storyTile(story, save), radius: 4, buildType: resp.buildType, label: resp.label },
    guide: '표시된 후보지에서 이용 동선과 주변 시설을 고려해 배치하세요.',
  });
  focusCamera(storyTile(story, save));
}

export function cancelPlacing() {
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
  const story = getStory(round.storyId)!;
  const resp = findResponse(story, round.responseId!)!;
  const building: Building = {
    id: newId('h'),
    type: resp.buildType,
    x: tile.x,
    y: tile.y,
    heart: true,
    label: resp.label,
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
  const tiles = [...allowedTiles(g.city, center, radius)].map((k) => {
    const [x, y] = k.split(',').map(Number);
    return { x, y, d: Math.hypot(x - center.x, y - center.y) };
  });
  tiles.sort((a, b) => a.d - b.d || a.y - b.y || a.x - b.x);
  return tiles.length > 0 && placeAt({ x: tiles[0].x, y: tiles[0].y });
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
export function submitReflection(text: string): boolean {
  const { round, save } = heartStore.get();
  const city = gameStore.get().city;
  if (!round || !save || !city || !round.placed || !round.emotion || round.evidenceIdx === undefined) return false;
  if ([...text.trim()].length < 30) return false;
  const story = getStory(round.storyId)!;
  const log: RoundLog = {
    storyId: story.id,
    emotion: round.emotion,
    intensity: round.intensity,
    evidenceIdx: round.evidenceIdx,
    hypothesisIdx: round.hypothesisIdx,
    decisionNote: round.decisionNote?.trim(),
    responseId: round.responseId!,
    placedTile: { x: round.placed.x, y: round.placed.y },
    design: round.design ?? { palette: [], pattern: '', dataUrl: '' },
    reflection: text.trim(),
    createdAt: Date.now(),
  };
  const next = completeRound(save, log, story);
  const res = persistHeart(next, city);
  fxSeq += 1;
  heartStore.set({
    save: next,
    round: null,
    previewUnlockId: null,
    savedAt: res.ok ? Date.now() : 0,
    energyFx: { id: fxSeq, amount: reflectionBonus(text) },
    saveWarn: res.warn,
    panel: story.final ? 'ending' : null,
  });
  if (!res.ok) showToast('⚠️ 저장 공간이 부족해 저장하지 못했어요. 선생님께 알려 주세요.');
  else if (res.warn) showToast('⚠️ 저장 공간이 거의 찼어요(4MB). 기록 파일로 저장해 두세요.');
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
  persistHeart(next, city);
  fxSeq += 1;
  heartStore.set({ save: next, savedAt: Date.now(), energyFx: { id: fxSeq, amount: 5 } });
  refreshGuide();
  return true;
}

export function openPanel(panel: Panel) {
  if (heartStore.get().round && panel !== null) return;
  heartStore.set({ panel });
  if (panel === null) {
    setEndingCamera(false);
    refreshGuide();
  }
}

export function restartPlayer() {
  const { save } = heartStore.get();
  if (!save) return;
  enterHeart(save.playerCode, true);
  const s = heartStore.get().save!;
  const city = gameStore.get().city!;
  const next = { ...s, tutorialSeen: true };
  persistHeart(next, city);
  heartStore.set({ save: next, panel: null });
}

/** 현재 표시용 에너지 (배치 후 비용이 미리 차감된 값) */
export function displayEnergy(s: HeartState): number {
  if (!s.save) return 0;
  const r = s.round;
  if (r?.placed && r.responseId) {
    const resp = findResponse(getStory(r.storyId)!, r.responseId);
    return Math.max(0, s.save.energy - (resp?.cost ?? 0));
  }
  return s.save.energy;
}
