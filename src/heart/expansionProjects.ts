import type { Chapter } from './chapters';
import type { DistrictProject, ProjectStep } from './projects';

type Plan = [title: string, place: string, ...choices: ProjectStep['choices'][]];

const PLANS: Partial<Record<Chapter['id'], [Plan, Plan, Plan]>> = {
  C5: [
    ['솔방울 캠핑 자리', '솔숲 입구', ['shelter', 'deck'], ['board', 'mural']],
    ['새가 노래하는 숲길', '조용한 새 관찰 자리', ['green', 'planter'], ['board', 'deck']],
    ['밤 모닥불 광장', '텐트 옆 빈 마당', ['light', 'shelter'], ['deck', 'ramp'], ['mural', 'board']],
  ],
  C6: [
    ['모두의 언덕 입구', '놀이터 아래쪽', ['ramp', 'board'], ['deck', 'green']],
    ['손도장 놀이터', '언덕 가운데 마당', ['mural', 'board'], ['play', 'shelter']],
    ['무지개 그늘 길', '놀이터 남쪽', ['green', 'planter'], ['shelter', 'deck'], ['mural', 'light']],
  ],
  C7: [
    ['저녁 연못 산책', '연못 서쪽 물가', ['light', 'board'], ['deck', 'shelter']],
    ['물소리 구경 자리', '연못 동쪽 둑', ['ramp', 'deck'], ['green', 'planter']],
    ['연꽃 그림 축제', '돌다리 남쪽', ['mural', 'board'], ['shelter', 'play'], ['light', 'green']],
  ],
  C8: [
    ['꽃씨 나눔 탁자', '온실 서쪽', ['deck', 'shelter'], ['mural', 'board']],
    ['향기 숨바꼭질', '온실 동쪽 꽃길', ['planter', 'green'], ['board', 'ramp']],
    ['열린 온실 마당', '온실 뒤 빈터', ['ramp', 'deck'], ['shelter', 'planter'], ['mural', 'play']],
  ],
  C9: [
    ['역 앞 약속 장소', '무지개역 서쪽', ['board', 'mural'], ['deck', 'shelter']],
    ['빗속의 대기 자리', '우산 가게 앞', ['shelter', 'ramp'], ['board', 'light']],
    ['기차 여행 안내길', '역 남쪽 산책길', ['ramp', 'light'], ['planter', 'deck'], ['mural', 'board']],
  ],
  C10: [
    ['별빛 산책 출발점', '천문대 올라가는 길', ['light', 'board'], ['ramp', 'deck']],
    ['함께 보는 별마루', '별빛 전망대 아래', ['shelter', 'deck'], ['mural', 'board']],
    ['열 동네의 별 축제', '천문대 남쪽 광장', ['mural', 'play'], ['light', 'green'], ['deck', 'planter']],
  ],
};

const SITES = [{ x: 6, y: 7 }, { x: 16, y: 5 }, { x: 17, y: 11 }] as const;
const UNLOCKS = [1, 2, 'ending'] as const;
const VISITORS = [1, 3, 4] as const;

export const EXPANSION_PROJECTS = (Object.entries(PLANS) as [Chapter['id'], [Plan, Plan, Plan]][])
  .flatMap(([chapter, plans]) => plans.map(([title, place, ...stages], index): DistrictProject => ({
    id: `${chapter.toLowerCase()}-build-${index + 1}`, chapter, title, place, site: SITES[index],
    residentId: `S${chapter.slice(1)}0${VISITORS[index]}`, unlock: UNLOCKS[index],
    request: `${place}에 시설을 이어 놓고 친구들과 오고 싶어요.`,
    feedback: '오늘 친구와 함께 왔어요. 다음엔 가족에게도 보여 주고 싶어요!',
    steps: stages.map((choices, step) => ({
      goal: ['먼저 친구를 만날 자리를 만들어요.', '그 옆에 함께 쓸 시설을 놓아요.', '모두가 알아볼 수 있도록 마무리해요.'][step],
      choices,
    })),
  })));
