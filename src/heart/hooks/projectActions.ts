import { allowedTiles, nearestAllowedTile, newId } from '../../game/city';
import { focusCamera, gameStore, setEndingCamera, showToast, type Placing } from '../../game/gameStore';
import type { Building, Tile } from '../../game/types';
import type { StudioDraft } from '../artStudio';
import { BLUEPRINTS, canFreeDesign, PROJECT_BY_ID, projectBuilds, projectStatus, type BlueprintId } from '../projects';
import { storageUsage, WARN_BYTES, writeCity } from '../save';
import { currentChapter } from '../storyEngine';
import type { RoundDesign } from '../types';
import { heartStore, openPanel, type ProjectDraft } from './useHeartStore';

export function openProjects(projectId: string | null = null) {
  const { save, round, projectDraft } = heartStore.get();
  if (!save || round || projectDraft) return;
  heartStore.set({ panel: 'projects', projectFocus: projectId });
  setEndingCamera(false);
}

function placingFrom(draft: ProjectDraft): Placing {
  return {
    center: draft.center,
    radius: draft.radius,
    buildType: draft.blueprint,
    label: BLUEPRINTS[draft.blueprint].name,
  };
}

export function beginProject(projectId: string, blueprint: BlueprintId) {
  const { save, round, panel, projectDraft } = heartStore.get();
  const { city } = gameStore.get();
  if (!save || !city || panel !== 'projects' || round || projectDraft) return;
  const chapter = currentChapter(save);
  const project = PROJECT_BY_ID.get(projectId);
  let draft: ProjectDraft;
  if (project?.chapter === chapter) {
    const status = projectStatus(save, city, project);
    if (!status.unlocked || status.done || !project.steps[status.next].choices.includes(blueprint)) return;
    const previous = status.builds[status.next - 1];
    const center = previous ? { x: previous.x, y: previous.y } : project.site;
    draft = { projectId, blueprint, center, radius: previous ? 2 : 3, slot: status.next };
  } else if (projectId === 'free' && canFreeDesign(save, city, chapter)) {
    const center = { x: Math.floor(city.width / 2), y: Math.floor(city.height / 2) };
    draft = { projectId, blueprint, center, radius: Math.ceil(Math.hypot(center.x, center.y)), slot: 0 };
  } else {
    return;
  }
  if (allowedTiles(city, draft.center, draft.radius).size === 0) {
    return false;
  }
  heartStore.set({ projectDraft: draft, panel: null, projectFocus: projectId });
  gameStore.set({ placing: placingFrom(draft), guide: null, toast: null });
  focusCamera(projectId === 'free' ? null : draft.center);
  return true;
}

export function selectProjectTile(tile: Tile) {
  const { projectDraft } = heartStore.get();
  const { city } = gameStore.get();
  if (!projectDraft || projectDraft.tile || !city) return;
  if (!allowedTiles(city, projectDraft.center, projectDraft.radius).has(`${tile.x},${tile.y}`)) {
    showToast('지도에서 표시된 빈자리를 골라 주세요.');
    return;
  }
  gameStore.set({ placing: null, toast: null });
  heartStore.set({ projectDraft: { ...projectDraft, tile, error: undefined } });
  focusCamera(tile);
}

export function selectNearestProjectTile() {
  const { projectDraft } = heartStore.get();
  const { city } = gameStore.get();
  if (!projectDraft || !city) return;
  const tile = nearestAllowedTile(city, projectDraft.center, projectDraft.radius);
  if (tile) selectProjectTile({ x: tile.x, y: tile.y });
}

export function returnToProjectMap() {
  const { projectDraft } = heartStore.get();
  if (!projectDraft?.tile) return;
  heartStore.set({ projectDraft: { ...projectDraft, tile: undefined, error: undefined } });
  gameStore.set({ placing: placingFrom(projectDraft), toast: null });
  focusCamera(projectDraft.projectId === 'free' ? null : projectDraft.center);
}

export function cancelProject() {
  const { projectDraft } = heartStore.get();
  if (!projectDraft) return;
  heartStore.set({ projectDraft: null, panel: 'projects' });
  gameStore.set({ placing: null, toast: null });
  focusCamera(null);
}

export function setProjectStudioDraft(studioDraft: StudioDraft) {
  const { projectDraft } = heartStore.get();
  if (projectDraft?.tile) heartStore.set({ projectDraft: { ...projectDraft, studioDraft } });
}

export function installProject(design?: RoundDesign) {
  const { save, projectDraft } = heartStore.get();
  const { city } = gameStore.get();
  if (!save || !projectDraft?.tile || !city) return;
  const { projectId, blueprint, tile, slot, center, radius } = projectDraft;
  const project = PROJECT_BY_ID.get(projectId);
  if (!allowedTiles(city, center, radius).has(`${tile.x},${tile.y}`)) {
    heartStore.set({ projectDraft: { ...projectDraft, error: '이 자리가 바뀌었어요. 지도에서 위치를 다시 골라 주세요.' } });
    return;
  }
  if (project && projectStatus(save, city, project).next !== slot) {
    heartStore.set({ projectDraft: { ...projectDraft, error: '이 단계는 이미 설치했어요. 프로젝트를 다시 열어 주세요.' } });
    return;
  }
  const { target, variant, name } = BLUEPRINTS[blueprint];
  const building: Building = {
    ...tile,
    id: newId('p'),
    label: name,
    type: blueprint,
    heart: true,
    project: { id: projectId, step: slot },
    art: { target, variant, tint: design?.palette, texture: design?.dataUrl || undefined, caption: design?.reason },
  };
  const updated = { ...city, buildings: [...city.buildings, building] };
  if (!writeCity(save, updated)) {
    heartStore.set({ projectDraft: { ...projectDraft, error: '저장 공간이 부족해 설치하지 못했어요. 일기장에서 기록을 파일로 저장할 수 있어요.' } });
    return;
  }
  const finished = project && projectStatus(save, updated, project).done;
  gameStore.set({ city: updated, placing: null });
  heartStore.set({ projectDraft: null, panel: 'projects', savedAt: Date.now(), saveWarn: storageUsage() > WARN_BYTES });
  focusCamera(null);
  showToast(finished ? `✓ ${project.title} 완성` : `✓ ${name} 설치 완료`);
}

export function visitProject(projectId: string) {
  const project = PROJECT_BY_ID.get(projectId);
  const { city } = gameStore.get();
  if (!project || !city) return;
  const built = projectBuilds(city, project).find(Boolean);
  if (!built) return;
  openPanel(null);
  focusCamera({ x: built.x, y: built.y });
  showToast(project.title);
}

export function undoFreeBuild(buildingId: string): boolean {
  const { save, panel, projectDraft } = heartStore.get();
  const { city } = gameStore.get();
  if (!save || !city || panel !== 'projects' || projectDraft) return false;
  const free = city.buildings.filter((building) => building.project?.id === 'free');
  if (free[free.length - 1]?.id !== buildingId) return false;
  const updated = { ...city, buildings: city.buildings.filter((building) => building.id !== buildingId) };
  if (!writeCity(save, updated)) return false;
  gameStore.set({ city: updated });
  heartStore.set({ savedAt: Date.now(), saveWarn: storageUsage() > WARN_BYTES });
  return true;
}
