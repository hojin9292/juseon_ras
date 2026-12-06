import type { Building, CityState, Tile } from '../game/types';
import type { Chapter } from './chapters';
import { EXPANSION_PROJECTS } from './expansionProjects';
import { chapterCompletedCount, isChapterDone } from './storyEngine';
import type { BuildType, HeartSave, StoryResponse } from './types';

type Blueprint = {
  name: string;
  detail: string;
  target: StoryResponse['designTarget'];
  variant?: string;
};

export type BlueprintId = BuildType | 'planter' | 'deck';

export const BLUEPRINTS: Record<BlueprintId, Blueprint> = {
  mural: { name: '이야기 벽화', detail: '이웃의 추억을 그림으로 남기는 벽', target: 'mural' },
  green: { name: '작은 숲', detail: '그늘과 거리감을 만드는 나무 세 그루', target: 'sign' },
  shelter: { name: '지붕 쉼터', detail: '비와 햇빛을 피하며 쉬는 자리', target: 'wall' },
  light: { name: '낮은 길 조명', detail: '바닥 가까이 비추는 따뜻한 등', target: 'sign', variant: 'angled' },
  ramp: { name: '경사로', detail: '손잡이를 잡고 오르내리는 완만한 길', target: 'sign' },
  play: { name: '놀이 마당', detail: '이웃 아이들이 함께 쓰는 작은 그네', target: 'sign' },
  board: { name: '그림 안내판', detail: '길과 시설을 그림으로 알려 주는 표지', target: 'sign' },
  planter: { name: '함께 가꾸는 화단', detail: '가까이에서 향과 색을 느끼는 높인 화단', target: 'sign' },
  deck: { name: '나무 마루', detail: '여럿이 앉거나 나란히 풍경을 보는 자리', target: 'sign' },
};

export interface ProjectStep {
  goal: string;
  choices: [BlueprintId, BlueprintId];
}

export interface DistrictProject {
  id: string;
  chapter: Chapter['id'];
  title: string;
  place: string;
  site: Tile;
  residentId: string;
  request: string;
  feedback: string;
  unlock: 1 | 2 | 'ending';
  steps: ProjectStep[];
}

export const PROJECTS: DistrictProject[] = [
  {
    id: 'riverside-walk', chapter: 'C1', title: '강변 산책길', place: '다리 서쪽 산책로', site: { x: 8, y: 5 },
    residentId: 'grandma', request: '다리까지 한 번에 걷기엔 숨이 차. 가는 길에 멈춰서 강을 바라볼 곳이 있으면 좋겠어.',
    feedback: '장을 보러 나가는 길에 여기서 한 번 쉬어. 전보다 강을 보는 시간이 길어졌구나.',
    unlock: 1, steps: [
      { goal: '산책 중 잠깐 멈춰 앉을 자리를 만들어요.', choices: ['deck', 'shelter'] },
      { goal: '쉬는 자리에서 길을 찾고 돌아가기 쉽게 해요.', choices: ['board', 'light'] },
    ],
  },
  {
    id: 'open-park', chapter: 'C1', title: '함께 오르는 공원', place: '동쪽 계단 공원 입구', site: { x: 16, y: 11 },
    residentId: 'wheelchair', request: '계단 앞에서 친구와 헤어지는 일이 많아요. 입구부터 같은 길로 갈 수 있으면 좋겠어요.',
    feedback: '오늘은 친구와 입구에서 만나 공원에 함께 들어갔어요. 다음엔 돌아오는 길도 같이 살펴보고 싶어요.',
    unlock: 2, steps: [
      { goal: '계단으로 안내하기 전에 다른 접근 방법을 마련해요.', choices: ['ramp', 'board'] },
      { goal: '입구를 지나 일행을 기다리거나 쉴 곳을 더해요.', choices: ['deck', 'shelter'] },
    ],
  },
  {
    id: 'river-evening', chapter: 'C1', title: '저녁의 강변 정거장', place: '동쪽 강변 상점가', site: { x: 16, y: 4 },
    residentId: 'rider', request: '해가 지면 배달 동선을 찾기 어려워요. 주민들 창문에는 불빛이 덜 닿았으면 해요.',
    feedback: '모퉁이에 멈춰 주소를 다시 확인할 수 있어요. 돌아가는 길에 불빛이 어느 쪽을 향하는지도 봤고요.',
    unlock: 'ending', steps: [
      { goal: '저녁에 길을 알아볼 수 있는 기준점을 세워요.', choices: ['light', 'board'] },
      { goal: '상점 앞에서 잠깐 멈출 공간을 만들어요.', choices: ['deck', 'shelter'] },
      { goal: '머무는 곳과 지나가는 길 사이에 낮은 경계를 더해요.', choices: ['planter', 'green'] },
    ],
  },
  {
    id: 'school-welcome', chapter: 'C2', title: '그림으로 읽는 등굣길', place: '학교 정문과 횡단보도 사이', site: { x: 11, y: 4 },
    residentId: 'newparent', request: '첫 등굣날 어디서 기다려야 하는지 몰랐어요. 글을 다 읽기 전에도 뭔지 알 수 있으면 좋겠어요.',
    feedback: '아이와 함께 그림을 보며 약속 장소를 정했어요. 말로 설명하기도 한결 쉬웠고요.',
    unlock: 1, steps: [
      { goal: '처음 온 사람이 정문을 알아볼 단서를 만들어요.', choices: ['board', 'mural'] },
      { goal: '약속을 기다리는 사람이 길 한가운데 서지 않게 해요.', choices: ['deck', 'shelter'] },
    ],
  },
  {
    id: 'quiet-route', chapter: 'C2', title: '숨 고르는 골목', place: '운동장 남쪽 조용한 길', site: { x: 12, y: 9 },
    residentId: 'quiet', request: '운동장 옆은 종소리랑 응원 소리가 겹쳐요. 집에 가는 길에 잠깐 숨 고를 자리가 필요해요.',
    feedback: '오늘은 운동장 소리가 커질 때 그 자리에서 잠깐 숨을 골랐어요. 함께 갈 친구에게도 알려 줬어요.',
    unlock: 2, steps: [
      { goal: '운동장 바로 옆을 피해서 한 걸음 물러날 자리를 잡아요.', choices: ['green', 'shelter'] },
      { goal: '조용히 쉬는 공간이라는 점을 낮은 경계나 표시로 알려요.', choices: ['planter', 'board'] },
    ],
  },
  {
    id: 'after-school', chapter: 'C2', title: '누구나 쓰는 방과 후 마당', place: '운동장 서쪽 빈터', site: { x: 8, y: 7 },
    residentId: 'youth', request: '학교가 끝나는 시간에 갈 데가 마땅치 않아요. 학교 안에 들어가지 않아도 친구를 만날 곳이 있으면 좋겠어요.',
    feedback: '오늘은 처음으로 제가 먼저 만나자고 했어요. 같이 뭘 할지 고를 수 있어서 편했어요.',
    unlock: 'ending', steps: [
      { goal: '친구와 나란히 머물 수 있는 중심 공간을 정해요.', choices: ['deck', 'play'] },
      { goal: '활동에서 잠시 떨어져 쉬어 갈 자리를 곁에 만들어요.', choices: ['shelter', 'green'] },
      { goal: '누구나 들어올 수 있는 마당이라는 표시를 꾸며요.', choices: ['mural', 'board'] },
    ],
  },
  {
    id: 'coast-rest', chapter: 'C3', title: '파도 곁 휴식처', place: '선착장 서쪽 바다 산책로', site: { x: 8, y: 10 },
    residentId: 'diver', request: '물질을 마치고 나면 짐과 몸을 잠깐 쉬게 해야 해. 일하는 길을 막지 않는 자리면 더 좋겠어.',
    feedback: '무거운 그물을 내려놓고 물 한 모금 마셨어. 산책 온 사람들도 앞길을 비켜서 지나가더구나.',
    unlock: 1, steps: [
      { goal: '바다에서 나온 주민이 짐을 내려놓을 자리를 마련해요.', choices: ['deck', 'shelter'] },
      { goal: '쉬는 곳과 일하는 길의 경계를 알아볼 수 있게 해요.', choices: ['planter', 'board'] },
    ],
  },
  {
    id: 'coast-senses', chapter: 'C3', title: '소리와 향으로 만나는 바다', place: '선착장 동쪽 산책로', site: { x: 15, y: 10 },
    residentId: 'traveler', request: '파도 소리가 가까워지면 좋아요. 머물 자리까지 가는 길도 손과 발로 느낄 수 있으면 좋겠어요.',
    feedback: '도착한 곳을 스스로 알아차리고 잠깐 멈출 수 있었어요. 오늘은 파도 소리를 듣다가 한참 머물렀어요.',
    unlock: 2, steps: [
      { goal: '발밑 질감이나 향으로 알아볼 수 있는 기준점을 둬요.', choices: ['deck', 'planter'] },
      { goal: '그곳까지 이어지는 길이나 손으로 짚을 수 있는 경계를 더해요.', choices: ['ramp', 'planter'] },
    ],
  },
  {
    id: 'port-table', chapter: 'C3', title: '항구의 열린 식탁', place: '수산시장 뒤편', site: { x: 6, y: 9 },
    residentId: 'sailor', request: '같이 일하는 분들을 저녁에 만나고 싶은데, 어디에 앉아도 되는지 잘 모르겠어요.',
    feedback: '동료와 같은 자리에 앉아서 각자 살던 곳의 음식을 이야기했어요. 다음엔 제가 먼저 가져오려고요.',
    unlock: 'ending', steps: [
      { goal: '서로 마주 보고 앉을 수 있는 중심 자리를 만들어요.', choices: ['deck', 'shelter'] },
      { goal: '처음 찾아오는 사람도 환영한다는 뜻을 더해요.', choices: ['mural', 'board'] },
      { goal: '저녁에도 자리를 찾거나 편하게 머물도록 마무리해요.', choices: ['light', 'planter'] },
    ],
  },
  {
    id: 'warm-market', chapter: 'C4', title: '찬바람을 피하는 자리', place: '시장 서쪽 입구', site: { x: 7, y: 7 },
    residentId: 'regular', request: '줄 설 때 찬바람을 오래 맞으면 힘들어. 어디서 기다릴지 보이는 자리가 있으면 좋겠구나.',
    feedback: '손을 녹이면서 차례를 기다렸어. 내 뒤로 오는 사람에게도 어디에 서면 되는지 알려 줬지.',
    unlock: 1, steps: [
      { goal: '장 보는 줄이 지나다니는 길을 막지 않도록 대기 장소를 잡아요.', choices: ['shelter', 'deck'] },
      { goal: '멀리서도 대기 장소를 찾을 표시를 놓아요.', choices: ['board', 'light'] },
    ],
  },
  {
    id: 'market-dawn', chapter: 'C4', title: '새벽을 여는 동선', place: '시장 동쪽 골목', site: { x: 16, y: 8 },
    residentId: 'cleaner', request: '해 뜨기 전에 수레를 밀고 와요. 모퉁이 짐에 걸리지 않고 정리할 수 있으면 한결 낫겠어요.',
    feedback: '골목을 도는 동안 수레가 막히지 않았어요. 짐을 내려 두는 쪽과 지나가는 쪽이 전보다 또렷해요.',
    unlock: 2, steps: [
      { goal: '수레가 지나는 길을 확인하고 꺾이는 지점에 단서를 둬요.', choices: ['light', 'board'] },
      { goal: '길가의 물건과 이동 동선을 구별할 구조를 설계해요.', choices: ['ramp', 'planter'] },
    ],
  },
  {
    id: 'winter-courtyard', chapter: 'C4', title: '겨울 안부 마당', place: '시장 남쪽 이웃 마당', site: { x: 12, y: 10 },
    residentId: 'single', request: '퇴근길에 동네 사람을 만나도 인사할 틈이 없어요. 차 한 잔 마시며 잠깐 머물 곳이 있으면 해요.',
    feedback: '눈이 오던 날 이웃과 나란히 앉았어요. 집에 가는 길에 서로 내일도 이 시간에 보자고 했어요.',
    unlock: 'ending', steps: [
      { goal: '혼자 와도 여럿이 와도 머물 수 있는 곳을 만들어요.', choices: ['shelter', 'deck'] },
      { goal: '마당으로 들어오는 길이 집 앞처럼 부담 없게 해요.', choices: ['light', 'ramp'] },
      { goal: '이웃이 다음 방문을 떠올릴 수 있는 작은 흔적을 남겨요.', choices: ['mural', 'planter'] },
    ],
  },
  ...EXPANSION_PROJECTS,
];

export const PROJECT_BY_ID = new Map(PROJECTS.map((project) => [project.id, project]));

export function districtProjects(chapter: string) {
  return PROJECTS.filter((project) => project.chapter === chapter);
}

export function projectBuilds(city: CityState, project: DistrictProject): (Building | undefined)[] {
  return project.steps.map((step, index) => city.buildings.find((building) =>
    building.project?.id === project.id && building.project.step === index
    && step.choices.some((choice) => choice === building.type)));
}

export function projectStatus(save: HeartSave, city: CityState, project: DistrictProject) {
  const builds = projectBuilds(city, project);
  const next = builds.findIndex((build) => !build);
  const done = next === -1;
  const chapterDone = isChapterDone(save, project.chapter);
  const unlocked = chapterDone || (project.unlock !== 'ending' && chapterCompletedCount(save, project.chapter) >= project.unlock);
  return { builds, next, done, unlocked };
}

export function canFreeDesign(save: HeartSave, city: CityState, chapter: string): boolean {
  return isChapterDone(save, chapter) && districtProjects(chapter).every((project) =>
    projectStatus(save, city, project).done);
}
