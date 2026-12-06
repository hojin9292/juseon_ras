import { RESIDENTS } from './residents';
import { STORIES_C2 } from './storiesC2';
import { STORIES_C3 } from './storiesC3';
import { STORIES_C4 } from './storiesC4';
import { EXPANSION_STORIES } from './expansion';
import type { Story } from './types';

/**
 * 마음 도시 사연 8개.
 * - S02(S01-r2가 염), S05(S04-r1이 염)는 locked: 트레이드오프로만 열린다.
 * - S08은 항상 마지막.
 * 모든 주민은 역할명으로만 부른다(실명 금지).
 */
const STORIES_C1: Story[] = [
  {
    id: 'S01',
    chapter: 'C1',
    order: 1,
    casel: ['social-awareness'],
    resident: RESIDENTS.grandma,
    tileHint: { x: 5, y: 3 },
    text: [
      '강 건너에 하수처리장이 생긴 뒤로 밤에 창문을 못 열어요.',
      "손주가 놀러 와도 '할머니 집 냄새 나'라며 금방 가 버려요.",
      '예전엔 이 강가가 우리 동네 자랑이었는데…',
    ],
    emotionHints: ['서운함', '무력감'],
    reflectionPrompt: '할머니가 정말 잃어버린 건 무엇이었을까요?',
    responses: [
      {
        id: 'r1', label: '🌳 냄새 막는 숲길', desc: '강변을 따라 나무를 심어 냄새를 막아요.',
        buildType: 'green', cost: 10, designTarget: 'none',
        reactions: [{ residentId: 'grandma', text: '냄새가 한결 덜해. 손주랑 산책도 했단다.', mood: 'warm' }],
      },
      {
        id: 'r2', label: '🎨 강변 벽화 거리', desc: '강변 벽에 그림을 그려 거리를 밝혀요.',
        buildType: 'mural', cost: 8, designTarget: 'mural',
        reactions: [{ residentId: 'grandma', text: '그림은 참 곱구나. 그런데 냄새는 그대로야…', mood: 'mixed' }],
        unlocksStoryId: 'S02',
      },
      {
        id: 'r3', label: '🖼️ 옛 강가 추억 쉼터', desc: '옛 강가 사진과 이야기를 담은 쉼터를 지어요.',
        buildType: 'shelter', cost: 12, designTarget: 'wall',
        reactions: [{ residentId: 'grandma', text: '손주한테 옛날 강 얘기를 해 줬어. 눈이 반짝이더라.', mood: 'warm' }],
      },
    ],
  },
  {
    id: 'S02',
    chapter: 'C1',
    order: 2,
    casel: ['relationship'],
    resident: RESIDENTS.shopkeeper,
    tileHint: 'auto',
    locked: true,
    text: [
      '벽화 거리가 생기고 사진 찍는 사람이 엄청 늘었어요.',
      '밤늦게까지 시끄럽고, 가게 앞에 쓰레기가 쌓여요.',
      '벽화는 좋은데, 저한테는 아무도 묻지 않았어요.',
    ],
    emotionHints: ['짜증', '서운함'],
    reflectionPrompt: '내가 만든 변화가 누군가에겐 불편이었다는 걸 알았을 때, 어떤 마음이 들었나요?',
    responses: [
      {
        id: 'r1', label: '🪧 "조용히 감상해요" 안내판', desc: '방문객에게 부탁하는 안내판을 세워요.',
        buildType: 'board', cost: 5, designTarget: 'sign',
        reactions: [{ residentId: 'shopkeeper', text: '조금 나아졌지만 밤엔 여전해요.', mood: 'mixed' }],
      },
      {
        id: 'r2', label: '🗣️ 주민 이야기 마당', desc: '이웃이 모여 규칙을 정하는 마당을 만들어요.',
        buildType: 'shelter', cost: 12, designTarget: 'wall',
        reactions: [
          { residentId: 'shopkeeper', text: '처음으로 제 얘기를 들어 줬네요. 같이 규칙을 정했어요.', mood: 'warm' },
          { residentId: 'grandma', text: '이웃끼리 얼굴 보니 좋구먼.', mood: 'warm' },
        ],
      },
      {
        id: 'r3', label: '🗑️ 벽화 거리 쓰레기 정거장', desc: '분리수거함과 안내판을 함께 세워요.',
        buildType: 'board', cost: 6, designTarget: 'sign',
        reactions: [{ residentId: 'shopkeeper', text: '가게 앞이 깨끗해졌어요. 고마워요.', mood: 'warm' }],
      },
    ],
  },
  {
    id: 'S03',
    chapter: 'C1',
    order: 3,
    casel: ['social-awareness', 'relationship'],
    resident: RESIDENTS.student,
    tileHint: { x: 11, y: 6 },
    text: [
      '이 동네로 이사 온 지 두 달 됐어요.',
      '쉬는 시간마다 다리 위에서 혼자 강만 봐요.',
      '말 걸고 싶은데, 어디서부터 해야 할지 모르겠어요.',
    ],
    emotionHints: ['외로움', '불안', '기대'],
    reflectionPrompt: '나도 새로운 곳에서 낯설었던 적이 있나요? 그때 무엇이 도움이 됐나요?',
    responses: [
      {
        id: 'r1', label: "🪑 다리 위 '말 걸기 벤치'", desc: '나란히 앉아 이야기 나누기 좋은 벤치예요.',
        buildType: 'shelter', cost: 8, designTarget: 'wall',
        reactions: [{ residentId: 'student', text: "옆에 앉은 애가 먼저 '여기 경치 좋지?'라고 했어요!", mood: 'warm' }],
      },
      {
        id: 'r2', label: '🎨 동네 아이들 공동 벽화', desc: '동네 아이들이 함께 칠하는 벽이에요.',
        buildType: 'mural', cost: 10, designTarget: 'mural',
        reactions: [{ residentId: 'student', text: '같이 칠하다 보니 이름을 외웠어요.', mood: 'warm' }],
      },
      {
        id: 'r3', label: '🏀 강변 농구장', desc: '강변에 누구나 쓰는 농구장을 만들어요.',
        buildType: 'play', cost: 12, designTarget: 'none',
        reactions: [{ residentId: 'student', text: '운동 잘하는 애들끼리만 해서… 그래도 구경은 재밌어요.', mood: 'mixed' }],
      },
    ],
  },
  {
    id: 'S04',
    chapter: 'C1',
    order: 4,
    casel: ['social-awareness', 'decision-making'],
    resident: RESIDENTS.rider,
    tileHint: { x: 18, y: 2 },
    text: [
      '새벽까지 배달을 해요.',
      '강변 골목이 너무 어두워서 오토바이를 세울 때마다 무서워요.',
      '얼마 전엔 넘어져서 무릎을 다쳤어요.',
    ],
    emotionHints: ['불안', '무력감'],
    reflectionPrompt: '보이지 않는 시간에 일하는 사람들을 위해 도시는 무엇을 해 줄 수 있을까요?',
    responses: [
      {
        id: 'r1', label: '💡 아주 밝은 골목 조명', desc: '골목 전체를 대낮처럼 환하게 비춰요.',
        buildType: 'light', cost: 8, designTarget: 'none', variant: 'bright',
        reactions: [{ residentId: 'rider', text: '대낮처럼 환해요! 이제 안 무서워요.', mood: 'warm' }],
        unlocksStoryId: 'S05',
      },
      {
        id: 'r2', label: '🌙 발밑만 비추는 은은한 조명', desc: '필요한 곳만 부드럽게 비춰요.',
        buildType: 'light', cost: 10, designTarget: 'none', variant: 'soft',
        reactions: [{ residentId: 'rider', text: '딱 필요한 만큼 밝아요.', mood: 'warm' }],
      },
      {
        id: 'r3', label: '☕ 24시 쉼터', desc: '밤에 일하는 사람들이 잠깐 쉬어 가는 곳이에요.',
        buildType: 'shelter', cost: 14, designTarget: 'wall',
        reactions: [{ residentId: 'rider', text: '잠깐 쉬어 갈 곳이 생겼어요. 동료들도 와요.', mood: 'warm' }],
      },
    ],
  },
  {
    id: 'S05',
    chapter: 'C1',
    order: 5,
    casel: ['self-management', 'relationship'],
    resident: RESIDENTS.examinee,
    tileHint: 'auto',
    locked: true,
    text: [
      '골목에 아주 밝은 조명이 생겼어요.',
      '제 방 창문으로 빛이 들어와서 새벽까지 잠을 못 자요.',
      '시험이 얼마 안 남았는데 너무 예민해져요.',
    ],
    emotionHints: ['짜증', '불안'],
    reflectionPrompt: '모두를 만족시키기 어려울 때, 나는 어떤 기준으로 결정하나요?',
    responses: [
      {
        id: 'r1', label: '🌙 조명 각도 낮추기', desc: '빛이 창문 대신 바닥을 향하게 해요.',
        buildType: 'light', cost: 4, designTarget: 'none', variant: 'angled',
        reactions: [
          { residentId: 'examinee', text: '이제 잘 수 있어요.', mood: 'warm' },
          { residentId: 'rider', text: '조금 어두워졌지만 괜찮아요.', mood: 'mixed' },
        ],
      },
      {
        id: 'r2', label: '🌿 창가 앞 가림 나무', desc: '창문 앞에 빛을 가려 줄 나무를 심어요.',
        buildType: 'green', cost: 8, designTarget: 'none',
        reactions: [{ residentId: 'examinee', text: '빛도 막히고 창밖이 예뻐졌어요.', mood: 'warm' }],
      },
      {
        id: 'r3', label: '🗣️ 두 사람의 대화 자리', desc: '두 사람이 만나 이야기할 자리를 마련해요.',
        buildType: 'shelter', cost: 10, designTarget: 'sign',
        reactions: [
          { residentId: 'examinee', text: '배달 기사님 사정도 알게 됐어요. 시간대별로 밝기를 조절하기로 했어요.', mood: 'warm' },
          { residentId: 'rider', text: '서로 이해했어요.', mood: 'warm' },
        ],
      },
    ],
  },
  {
    id: 'S06',
    chapter: 'C1',
    order: 6,
    casel: ['decision-making', 'social-awareness'],
    resident: RESIDENTS.wheelchair,
    tileHint: { x: 17, y: 11 },
    text: [
      '새로 생긴 강변 공원에 가 보고 싶었어요.',
      '그런데 입구가 전부 계단이라 들어갈 수가 없더라고요.',
      "'모두의 공원'이라는 간판이 조금 씁쓸했어요.",
    ],
    emotionHints: ['서운함', '무력감'],
    reflectionPrompt: "'모두'를 위한 공간을 만들 때, 나는 누구를 떠올렸나요? 누구를 잊고 있었나요?",
    responses: [
      {
        id: 'r1', label: '♿ 완만한 경사로', desc: '누구나 오를 수 있는 완만한 길을 내요.',
        buildType: 'ramp', cost: 10, designTarget: 'none',
        reactions: [
          { residentId: 'wheelchair', text: '드디어 강을 가까이서 봤어요.', mood: 'warm' },
          { residentId: 'stroller', text: '저희도 편해졌어요!', mood: 'warm' },
        ],
      },
      {
        id: 'r2', label: '🖐️ 손으로 느끼는 입체 벽화', desc: '만지고 느낄 수 있는 벽화를 만들어요.',
        buildType: 'mural', cost: 10, designTarget: 'mural',
        reactions: [{ residentId: 'wheelchair', text: '벽화는 좋은데, 아직 들어갈 수는 없네요.', mood: 'mixed' }],
      },
      {
        id: 'r3', label: '🪑 낮은 높이 강변 전망대', desc: '앉은 눈높이에 맞춘 전망대예요.',
        buildType: 'shelter', cost: 12, designTarget: 'wall',
        reactions: [{ residentId: 'wheelchair', text: '눈높이가 맞는 전망대는 처음이에요.', mood: 'warm' }],
      },
    ],
  },
  {
    id: 'S07',
    chapter: 'C1',
    order: 7,
    casel: ['decision-making'],
    resident: RESIDENTS.parent,
    tileHint: { x: 3, y: 12 },
    text: [
      '동네에 아이가 뛰어놀 곳이 없어요.',
      '그런데 빈 땅을 주차장으로 만들자는 이웃도 많아요.',
      '둘 다 필요한 건 아는데, 누구 편을 들어야 할지 모르겠어요.',
    ],
    emotionHints: ['무력감', '기대'],
    reflectionPrompt: '둘 다 필요한 것 사이에서 나는 무엇을 선택했고, 그 이유는 무엇인가요?',
    responses: [
      {
        id: 'r1', label: '🛝 놀이터', desc: '빈 땅을 아이들의 놀이터로 만들어요.',
        buildType: 'play', cost: 12, designTarget: 'wall',
        reactions: [
          { residentId: 'parent', text: '아이들 웃음소리가 들려요.', mood: 'warm' },
          { residentId: 'driver', text: '차 댈 곳이 더 없어졌어요.', mood: 'cool' },
        ],
      },
      {
        id: 'r2', label: '🅿️ 주말엔 놀이터, 평일엔 주차장', desc: '요일마다 쓰임을 나눠요.',
        buildType: 'play', cost: 10, designTarget: 'sign',
        reactions: [
          { residentId: 'parent', text: '주말만이라도 다행이에요.', mood: 'mixed' },
          { residentId: 'driver', text: '평일엔 괜찮네요.', mood: 'mixed' },
        ],
      },
      {
        id: 'r3', label: '🌳 주차장 + 옥상 놀이 정원', desc: '아래는 주차장, 위는 놀이 정원이에요.',
        buildType: 'green', cost: 15, designTarget: 'wall',
        reactions: [
          { residentId: 'parent', text: '생각도 못 한 방법이에요!', mood: 'warm' },
          { residentId: 'driver', text: '둘 다 됐네요.', mood: 'warm' },
        ],
      },
    ],
  },
  {
    id: 'S08',
    chapter: 'C1',
    order: 8,
    casel: ['self-awareness'],
    resident: RESIDENTS.me,
    tileHint: { x: 12, y: 11 },
    final: true,
    text: [
      '여러 주민의 이야기를 들어 왔어요.',
      "그런데 이 도시에서 '나'를 위한 자리는 어디일까요?",
      '내 마음이 쉴 수 있는 공간을 하나 만들어 봅시다.',
    ],
    emotionHints: ['기대', '고마움'],
    reflectionPrompt: "내가 만든 '나의 마음 공간'을 한 문장으로 소개해 주세요.",
    responses: [
      {
        id: 'r1', label: '🏠 나만의 작은 방', desc: '나만 아는 작고 포근한 방이에요.',
        buildType: 'shelter', cost: 0, designTarget: 'wall',
        reactions: [{ residentId: '@warm', text: '여기 참 너답다.', mood: 'warm' }],
      },
      {
        id: 'r2', label: '🎨 나의 감정 벽화', desc: '지금 내 마음을 색으로 그려요.',
        buildType: 'mural', cost: 0, designTarget: 'mural',
        reactions: [{ residentId: '@warm', text: '이 색들, 네 마음이구나.', mood: 'warm' }],
      },
      {
        id: 'r3', label: '🌳 혼자 걷는 숲길', desc: '생각을 정리하며 걷는 조용한 길이에요.',
        buildType: 'green', cost: 0, designTarget: 'none',
        reactions: [{ residentId: '@warm', text: '가끔 나도 여기 와도 될까?', mood: 'warm' }],
      },
    ],
  },
];

export const STORIES: Story[] = [...STORIES_C1, ...STORIES_C2, ...STORIES_C3, ...STORIES_C4, ...EXPANSION_STORIES];

export const FINAL_STORY_ID = 'S08';

export function chapterStories(chapter: string): Story[] {
  return STORIES.filter((s) => s.chapter === chapter);
}

export function finalStoryOf(chapter: string): Story | undefined {
  return STORIES.find((s) => s.chapter === chapter && s.final);
}

export function getStory(id: string): Story | undefined {
  return STORIES.find((s) => s.id === id);
}
