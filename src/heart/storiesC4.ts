import { RESIDENTS } from './residents';
import type { Story } from './types';

/**
 * 챕터 4 · 겨울 시장 골목 (겨울)
 * - S35(S33-r2가 염)는 locked: 지붕 장터가 만든 새 갈등
 * - S36은 챕터 마지막이자 마음 도시 전체의 마무리
 */
export const STORIES_C4: Story[] = [
  {
    id: 'S31',
    chapter: 'C4',
    order: 1,
    casel: ['social-awareness'],
    resident: RESIDENTS.regular,
    tileHint: { x: 6, y: 4 },
    text: [
      '시장 국숫집에도 이제 기계로 주문하라더구나.',
      '뒤에 줄 선 사람들 눈치가 보여서 그냥 돌아 나왔어.',
      '사람한테 "국수 한 그릇이요" 하던 때가 그립구나.',
    ],
    emotionHints: ['무력감', '서운함'],
    reflectionPrompt: '할아버지가 잃어버린 것은 국수 한 그릇이었을까요, 다른 무엇이었을까요?',
    responses: [
      {
        id: 'r1', label: '🪧 큰 글씨 그림 주문판', desc: '메뉴를 크게 그리고, 손가락으로 짚으면 주문되는 판이에요.',
        buildType: 'board', cost: 6, designTarget: 'sign',
        reactions: [{ residentId: 'regular', text: '그림을 짚으니 국수가 나오더라. 허허.', mood: 'warm' }],
      },
      {
        id: 'r2', label: '🏡 세대 공감 디지털 사랑방', desc: '학생 도우미가 기계 쓰는 법을 천천히 알려 주는 곳이에요.',
        buildType: 'shelter', cost: 11, designTarget: 'wall',
        reactions: [
          { residentId: 'regular', text: '손주뻘 학생이 천천히 알려 줬어. 다음엔 내가 옆 사람한테 알려 줄 거야.', mood: 'warm' },
          { residentId: 'single', text: '도우미 하면서 동네 어르신들이랑 친해졌어요.', mood: 'warm' },
        ],
      },
      {
        id: 'r3', label: '🎨 추억의 시장 벽화', desc: '옛 시장 풍경을 담은 벽화예요.',
        buildType: 'mural', cost: 8, designTarget: 'mural',
        reactions: [{ residentId: 'regular', text: '옛 시장 그림은 반갑지. 그런데 주문은 여전히 어렵구먼.', mood: 'mixed' }],
      },
    ],
  },
  {
    id: 'S32',
    chapter: 'C4',
    order: 2,
    casel: ['self-awareness', 'relationship'],
    resident: RESIDENTS.single,
    tileHint: { x: 21, y: 7 },
    text: [
      '이사 온 지 1년이 됐는데 이웃과 인사해 본 적이 없어요.',
      '지난달 감기로 앓았을 때 죽 한 그릇 사다 줄 사람이 없더라고요.',
      '먼저 다가가고 싶은데, 어색해서 늘 그냥 지나쳐요.',
    ],
    emotionHints: ['외로움', '기대'],
    reflectionPrompt: '먼저 다가가기 어려운 사람에게는 어떤 계기가 필요할까요?',
    responses: [
      {
        id: 'r1', label: '🏡 함께 밥 먹는 골목 식탁', desc: '한 달에 한 번 이웃이 반찬을 나누는 긴 식탁이에요.',
        buildType: 'shelter', cost: 11, designTarget: 'wall',
        reactions: [
          { residentId: 'single', text: '옆집 할아버지랑 처음으로 같이 밥을 먹었어요.', mood: 'warm' },
          { residentId: 'regular', text: '젊은이가 김치를 맛있게 먹더구나.', mood: 'warm' },
        ],
      },
      {
        id: 'r2', label: '🪧 동네 나눔 게시판', desc: '필요한 물건과 도움을 주고받는 게시판이에요.',
        buildType: 'board', cost: 6, designTarget: 'sign',
        reactions: [{ residentId: 'single', text: '물건은 나눴는데, 얼굴은 아직 잘 몰라요.', mood: 'mixed' }],
      },
      {
        id: 'r3', label: '🌳 아침 산책 모임 숲길', desc: '아침마다 이웃끼리 함께 걷는 눈 덮인 숲길이에요.',
        buildType: 'green', cost: 9, designTarget: 'none',
        reactions: [{ residentId: 'single', text: '매일 아침 같은 얼굴들과 인사해요. 그게 참 좋아요.', mood: 'warm' }],
      },
    ],
  },
  {
    id: 'S33',
    chapter: 'C4',
    order: 3,
    casel: ['relationship', 'decision-making'],
    resident: RESIDENTS.vendor,
    tileHint: { x: 12, y: 8 },
    text: [
      '30년 동안 이 자리에서 붕어빵을 구웠어.',
      '새 상가가 들어오면서 자리를 비켜 달라는 말을 들었지.',
      '나도 이 시장의 일부인데, 어디로 가야 할지 모르겠어.',
    ],
    emotionHints: ['불안', '서운함'],
    reflectionPrompt: '오래 있던 사람과 새로 온 사람이 같은 공간을 나눌 때, 무엇을 기준으로 정해야 할까요?',
    responses: [
      {
        id: 'r1', label: '🎨 노점 이야기 벽화', desc: '시장을 지켜 온 노점 상인들의 이야기를 그려요.',
        buildType: 'mural', cost: 8, designTarget: 'mural',
        reactions: [{ residentId: 'vendor', text: '내 얼굴이 벽에 있으니 쑥스럽네. 그래도 자리는 그대로야.', mood: 'mixed' }],
      },
      {
        id: 'r2', label: '🏡 함께 쓰는 지붕 장터', desc: '노점과 가게가 함께 쓰는, 눈비를 막는 지붕 장터예요.',
        buildType: 'shelter', cost: 12, designTarget: 'wall',
        reactions: [{ residentId: 'vendor', text: '지붕 아래에 내 자리가 생겼어. 눈이 와도 끄떡없지.', mood: 'warm' }],
        unlocksStoryId: 'S35',
      },
      {
        id: 'r3', label: '🪧 노점 자리 약속판', desc: '노점 자리와 시간을 상인들이 함께 정해 붙여요.',
        buildType: 'board', cost: 6, designTarget: 'sign',
        reactions: [{ residentId: 'vendor', text: '약속은 생겼는데, 눈 오는 날은 장사를 못 해.', mood: 'mixed' }],
      },
    ],
  },
  {
    id: 'S34',
    chapter: 'C4',
    order: 4,
    casel: ['social-awareness', 'self-management'],
    resident: RESIDENTS.cleaner,
    tileHint: { x: 4, y: 10 },
    text: [
      '새벽 4시에 나오면 손발이 얼어붙어요.',
      '쉴 곳이 없어서 청소차 옆에서 잠깐 몸을 녹여요.',
      '사람들은 깨끗한 거리만 보지, 치우는 사람은 잘 못 봐요.',
    ],
    emotionHints: ['무력감', '서운함'],
    reflectionPrompt: '우리가 누리는 편리함 뒤에서 보이지 않게 일하는 사람은 누가 있을까요?',
    responses: [
      {
        id: 'r1', label: '🏡 따뜻한 새벽 쉼터', desc: '새벽에 일하는 사람들이 몸을 녹이는 작은 쉼터예요.',
        buildType: 'shelter', cost: 10, designTarget: 'wall',
        reactions: [{ residentId: 'cleaner', text: '따뜻한 차 한 잔 마실 곳이 생겼어요.', mood: 'warm' }],
      },
      {
        id: 'r2', label: '💡 새벽 골목 조명', desc: '어두운 새벽 골목을 밝혀 미끄러운 길을 보이게 해요.',
        buildType: 'light', cost: 8, designTarget: 'none',
        reactions: [{ residentId: 'cleaner', text: '넘어질 걱정은 줄었어요. 그래도 추운 건 여전해요.', mood: 'mixed' }],
      },
      {
        id: 'r3', label: '🪧 고마움 쪽지 게시판', desc: '주민들이 거리를 치우는 사람에게 쪽지를 남기는 판이에요.',
        buildType: 'board', cost: 5, designTarget: 'sign',
        reactions: [
          { residentId: 'cleaner', text: "아이가 '고마워요'라고 써 줬어요. 하루 종일 생각났어요.", mood: 'warm' },
          { residentId: 'vendor', text: '나도 한 장 붙였지. 붕어빵 쿠폰이야.', mood: 'warm' },
        ],
      },
    ],
  },
  {
    id: 'S37',
    chapter: 'C4',
    order: 5,
    casel: ['social-awareness', 'decision-making'],
    resident: RESIDENTS.dogowner,
    tileHint: { x: 16, y: 10 },
    text: [
      '눈이 쌓이면 강아지와 산책할 곳이 시장 골목뿐이에요.',
      '개를 보면 피하거나 눈살을 찌푸리는 분들이 있어요.',
      '개를 무서워하는 마음도 이해해요. 그래도 우리 강아지도 이 동네 가족이에요.',
    ],
    emotionHints: ['서운함', '불안'],
    reflectionPrompt: '반려견을 아끼는 마음과 개를 무서워하는 마음, 둘 다 존중하는 방법은 무엇일까요?',
    responses: [
      {
        id: 'r1', label: '🛝 울타리 있는 반려견 놀이터', desc: '목줄을 풀고 뛰어놀 수 있는 울타리 놀이터예요.',
        buildType: 'play', cost: 10, designTarget: 'none',
        reactions: [
          { residentId: 'dogowner', text: '강아지가 신나게 뛰었어요. 골목에서 덜 긴장해요.', mood: 'warm' },
          { residentId: 'regular', text: '울타리가 있으니 나도 마음 놓고 지나가.', mood: 'warm' },
        ],
      },
      {
        id: 'r2', label: '🪧 함께 걷는 산책 예절 안내판', desc: '목줄·배변·거리 두기 약속을 그림으로 알려요.',
        buildType: 'board', cost: 5, designTarget: 'sign',
        reactions: [{ residentId: 'dogowner', text: '약속을 지키니 인사해 주는 분이 생겼어요. 산책 공간은 여전히 좁지만요.', mood: 'mixed' }],
      },
      {
        id: 'r3', label: '🌳 눈길 산책 숲길', desc: '시장과 떨어진 곳에 눈을 치운 산책 숲길을 만들어요.',
        buildType: 'green', cost: 9, designTarget: 'none',
        reactions: [{ residentId: 'dogowner', text: '시장 골목이 붐빌 때도 걸을 곳이 생겼어요.', mood: 'warm' }],
      },
    ],
  },
  {
    id: 'S35',
    chapter: 'C4',
    order: 6,
    casel: ['relationship', 'decision-making'],
    resident: RESIDENTS.cafe,
    tileHint: 'auto',
    locked: true,
    text: [
      '지붕 장터가 생긴 건 시장에 좋은 일이에요.',
      '그런데 주말엔 장터 줄이 가게 입구까지 막아서 손님이 못 들어와요.',
      '저도 대출을 받아 연 가게라서, 이 시장에서 살아남고 싶어요.',
    ],
    emotionHints: ['불안', '짜증'],
    reflectionPrompt: '한 사람을 도운 선택이 다른 사람을 어렵게 할 때, 두 사람 모두를 위한 방법은 무엇일까요?',
    responses: [
      {
        id: 'r1', label: '🪧 통로 표시 바닥 안내', desc: '줄 서는 곳과 가게 통로를 바닥에 표시해요.',
        buildType: 'board', cost: 5, designTarget: 'sign',
        reactions: [{ residentId: 'cafe', text: '입구는 열렸어요. 그래도 서로 어색해요.', mood: 'mixed' }],
      },
      {
        id: 'r2', label: '🗣️ 시장 상인 모임 마당', desc: '노점과 가게 상인이 함께 시장 운영을 의논하는 자리예요.',
        buildType: 'shelter', cost: 12, designTarget: 'wall',
        reactions: [
          { residentId: 'cafe', text: '붕어빵이랑 커피를 같이 파는 세트를 만들기로 했어요!', mood: 'warm' },
          { residentId: 'vendor', text: '젊은 사장이 아이디어가 좋더구먼.', mood: 'warm' },
        ],
      },
      {
        id: 'r3', label: '🌳 쉬어 가는 화분 길', desc: '줄과 통로 사이에 화분을 놓아 자연스럽게 나눠요.',
        buildType: 'green', cost: 8, designTarget: 'none',
        reactions: [{ residentId: 'cafe', text: '길이 예뻐졌어요. 주말 줄은 아직 길지만요.', mood: 'mixed' }],
      },
    ],
  },
  {
    id: 'S36',
    chapter: 'C4',
    order: 7,
    casel: ['self-awareness'],
    resident: RESIDENTS.me4,
    tileHint: { x: 12, y: 12 },
    final: true,
    text: [
      '올해 나는 많은 사람의 이야기를 들었어요.',
      '모든 문제를 해결하지는 못했지만, 귀 기울이는 법을 배웠어요.',
      '이제 내 이야기도 누군가에게 들려주고 싶어요.',
    ],
    emotionHints: ['고마움', '기대'],
    reflectionPrompt: '마음 도시를 만들며 달라진 나의 모습을 한 문장으로 적어 보세요.',
    responses: [
      {
        id: 'r1', label: '🎨 내 이야기 벽화', desc: '이번에는 내 이야기를 그려 이웃에게 들려줘요.',
        buildType: 'mural', cost: 0, designTarget: 'mural',
        reactions: [{ residentId: '@warm', text: '이번엔 네 이야기를 들을 차례구나.', mood: 'warm' }],
      },
      {
        id: 'r2', label: '🏡 모두의 따뜻한 쉼터', desc: '나도, 이웃도 함께 머물 수 있는 쉼터예요.',
        buildType: 'shelter', cost: 0, designTarget: 'wall',
        reactions: [{ residentId: '@warm', text: '네 덕분에 이 골목이 따뜻해졌어.', mood: 'warm' }],
      },
      {
        id: 'r3', label: '💡 겨울밤 등불 길', desc: '추운 밤에도 길을 밝혀 주는 등불 길이에요.',
        buildType: 'light', cost: 0, designTarget: 'none',
        reactions: [{ residentId: '@warm', text: '네가 켠 불빛이 여기까지 보여.', mood: 'warm' }],
      },
    ],
  },
];
