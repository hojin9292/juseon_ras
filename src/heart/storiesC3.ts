import { RESIDENTS } from './residents';
import type { Story } from './types';

/**
 * 챕터 3 · 바닷가 마을 (여름)
 * - S25(S23-r3가 염)는 locked: 눈으로만 즐기는 벽화 골목이 놓친 사람
 * - S26은 챕터 마지막 (나를 위한 공간)
 */
export const STORIES_C3: Story[] = [
  {
    id: 'S21',
    chapter: 'C3',
    order: 1,
    casel: ['social-awareness'],
    resident: RESIDENTS.diver,
    tileHint: { x: 4, y: 10 },
    text: [
      '바다에 쓰레기가 늘어서 물질을 나가도 빈손일 때가 많아.',
      '젊은 사람들은 다 도시로 떠나고, 같이 물질하던 동무들도 하나둘 그만뒀지.',
      '평생 해 온 일인데 이제 아무도 궁금해하지 않는 것 같아.',
    ],
    emotionHints: ['무력감', '서운함'],
    reflectionPrompt: '해녀 할머니가 지키고 싶었던 것은 바다였을까요, 자신의 일이었을까요?',
    responses: [
      {
        id: 'r1', label: '🌳 바닷가 해초 정원', desc: '해안에 식물을 심어 모래와 바다 생물을 지켜요.',
        buildType: 'green', cost: 10, designTarget: 'none',
        reactions: [{ residentId: 'diver', text: '보기 좋구나. 그래도 쓰레기는 계속 떠밀려 와.', mood: 'mixed' }],
      },
      {
        id: 'r2', label: '🖼️ 물질 이야기 쉼터', desc: '해녀의 도구와 이야기를 보고 들을 수 있는 쉼터예요.',
        buildType: 'shelter', cost: 12, designTarget: 'wall',
        reactions: [{ residentId: 'diver', text: '관광 온 아이가 내 숨비소리를 따라 하더라. 허허.', mood: 'warm' }],
      },
      {
        id: 'r3', label: '🪧 함께 줍는 바다 안내판', desc: '주말마다 함께 쓰레기를 줍자는 모임 안내판이에요.',
        buildType: 'board', cost: 6, designTarget: 'sign',
        reactions: [
          { residentId: 'diver', text: '주말마다 같이 줍는 사람이 생겼어.', mood: 'warm' },
          { residentId: 'sailor', text: '저도 같이 주웠어요. 할머니가 귤을 주셨어요.', mood: 'warm' },
        ],
      },
    ],
  },
  {
    id: 'S22',
    chapter: 'C3',
    order: 2,
    casel: ['social-awareness', 'relationship'],
    resident: RESIDENTS.sailor,
    tileHint: { x: 13, y: 9 },
    text: [
      '배에서 내리면 갈 곳이 없어요.',
      '고향에 영상 통화를 하고 싶은데, 가게에 오래 앉아 있으면 눈치가 보여요.',
      '마을 사람들이 저를 보면 길을 비켜요. 저는 무서운 사람이 아닌데요.',
    ],
    emotionHints: ['외로움', '서운함'],
    reflectionPrompt: "낯선 사람을 '무섭다'고 느끼는 마음과 '환영받고 싶은' 마음 사이에는 무엇이 필요할까요?",
    responses: [
      {
        id: 'r1', label: '🏡 누구나 쉬는 항구 쉼터', desc: '와이파이와 의자가 있는, 눈치 보지 않고 쉬는 곳이에요.',
        buildType: 'shelter', cost: 10, designTarget: 'wall',
        reactions: [{ residentId: 'sailor', text: '엄마랑 오래 통화했어요. 마음이 놓여요.', mood: 'warm' }],
      },
      {
        id: 'r2', label: '🪧 여러 언어 마을 안내판', desc: '마을 지도와 생활 정보를 여러 언어로 알려요.',
        buildType: 'board', cost: 6, designTarget: 'sign',
        reactions: [{ residentId: 'sailor', text: '길은 찾기 쉬워졌어요. 그런데 아직 아는 사람이 없어요.', mood: 'mixed' }],
      },
      {
        id: 'r3', label: '🛝 함께 공 차는 바닷가 공터', desc: '주민과 선원이 어울려 운동하는 공터예요.',
        buildType: 'play', cost: 9, designTarget: 'none',
        reactions: [
          { residentId: 'sailor', text: '같이 공을 찼더니 이름을 불러 주는 친구가 생겼어요.', mood: 'warm' },
          { residentId: 'diver', text: '공 차는 소리에 마을이 젊어진 것 같구먼.', mood: 'warm' },
        ],
      },
    ],
  },
  {
    id: 'S23',
    chapter: 'C3',
    order: 3,
    casel: ['decision-making', 'relationship'],
    resident: RESIDENTS.innkeeper,
    tileHint: { x: 15, y: 6 },
    text: [
      '관광객이 늘어서 민박 손님은 많아졌어요. 고마운 일이죠.',
      '그런데 밤늦게 해변에서 폭죽을 터뜨리고, 골목마다 차를 세워요.',
      '오지 말라는 게 아니라, 함께 지킬 약속이 필요해요.',
    ],
    emotionHints: ['짜증', '기대'],
    reflectionPrompt: '손님도 이웃도 지키는 약속을 만들 때, 누구의 목소리가 빠지기 쉬울까요?',
    responses: [
      {
        id: 'r1', label: '🪧 해변 약속 안내판', desc: '폭죽·주차·쓰레기 약속을 알기 쉽게 알려요.',
        buildType: 'board', cost: 5, designTarget: 'sign',
        reactions: [{ residentId: 'innkeeper', text: '읽는 사람은 지켜요. 안 읽는 사람이 문제지만요.', mood: 'mixed' }],
      },
      {
        id: 'r2', label: '💡 은은한 해변 산책 조명', desc: '밤에도 안전하지만 집으로 빛이 새지 않는 낮은 조명이에요.',
        buildType: 'light', cost: 8, designTarget: 'none', variant: 'soft',
        reactions: [
          { residentId: 'innkeeper', text: '밤 산책하는 손님들이 조용해졌어요. 분위기 덕분인가 봐요.', mood: 'warm' },
          { residentId: 'lifeguard', text: '밤바다 순찰이 훨씬 수월해요.', mood: 'warm' },
        ],
      },
      {
        id: 'r3', label: '🎨 마을 자랑 벽화 골목', desc: '바다 마을 풍경을 그린 사진 명소 골목이에요.',
        buildType: 'mural', cost: 8, designTarget: 'mural',
        reactions: [{ residentId: 'innkeeper', text: '손님들이 골목에서 사진 찍느라 바빠요. 해변은 조용해졌네요.', mood: 'warm' }],
        unlocksStoryId: 'S25',
      },
    ],
  },
  {
    id: 'S24',
    chapter: 'C3',
    order: 4,
    casel: ['self-management', 'relationship'],
    resident: RESIDENTS.lifeguard,
    tileHint: { x: 19, y: 10 },
    text: [
      '안전선을 넘어 깊은 곳까지 들어가는 사람이 많아요.',
      '위험하다고 말리면 오히려 저한테 화를 내요.',
      '하루 종일 햇볕 아래 서 있는데, 그늘 한 칸이 없어요.',
    ],
    emotionHints: ['짜증', '무력감'],
    reflectionPrompt: '다른 사람의 안전을 지키는 사람의 마음은 누가 지켜 줄 수 있을까요?',
    responses: [
      {
        id: 'r1', label: '🏡 안전 요원 그늘 쉼터', desc: '바다가 잘 보이는 그늘 쉼터와 물 마시는 곳이에요.',
        buildType: 'shelter', cost: 9, designTarget: 'wall',
        reactions: [{ residentId: 'lifeguard', text: '잠깐 쉬니까 다시 웃으면서 말할 수 있어요.', mood: 'warm' }],
      },
      {
        id: 'r2', label: '🪧 그림으로 보는 안전 안내판', desc: '깊이와 물살을 그림으로 보여 주는 안내판이에요.',
        buildType: 'board', cost: 6, designTarget: 'sign',
        reactions: [{ residentId: 'lifeguard', text: '아이들이 그림을 보고 먼저 물어봐요. 그늘은 아직 없지만요.', mood: 'mixed' }],
      },
      {
        id: 'r3', label: '💡 저녁 바다 안전 조명', desc: '해 질 녘 물가를 비추는 조명이에요.',
        buildType: 'light', cost: 8, designTarget: 'none',
        reactions: [{ residentId: 'lifeguard', text: '저녁 사고는 줄었어요. 낮에는 여전히 덥네요.', mood: 'mixed' }],
      },
    ],
  },
  {
    id: 'S27',
    chapter: 'C3',
    order: 5,
    casel: ['relationship', 'self-management'],
    resident: RESIDENTS.fisher,
    tileHint: { x: 14, y: 10 },
    text: [
      '도시에서 내려와 배를 탄 지 1년이 됐어요.',
      '마을 회의에서 제 의견을 말하면 "뭘 안다고"라는 말이 먼저 돌아와요.',
      '어르신들께 배우고 싶고, 이 마을에 오래 뿌리내리고 싶어요.',
    ],
    emotionHints: ['서운함', '기대'],
    reflectionPrompt: '새로 온 사람과 오래 산 사람이 서로에게 배우려면 무엇이 필요할까요?',
    responses: [
      {
        id: 'r1', label: '🏡 세대가 만나는 그물 손질 마당', desc: '어르신과 젊은 어부가 함께 그물을 손질하며 이야기하는 마당이에요.',
        buildType: 'shelter', cost: 11, designTarget: 'wall',
        reactions: [
          { residentId: 'fisher', text: '그물 매듭을 배우면서 처음으로 칭찬을 들었어요.', mood: 'warm' },
          { residentId: 'diver', text: '젊은 손이 야무지더구먼.', mood: 'warm' },
        ],
      },
      {
        id: 'r2', label: '🪧 마을 의견 게시판', desc: '회의에서 말하기 어려운 의견도 적어 붙이는 판이에요.',
        buildType: 'board', cost: 5, designTarget: 'sign',
        reactions: [{ residentId: 'fisher', text: '제 의견이 붙어 있긴 한데, 읽은 사람이 있을까요?', mood: 'mixed' }],
      },
      {
        id: 'r3', label: '🛝 마을 축제 놀이 마당', desc: '세대가 함께 즐기는 바닷가 축제 공간이에요.',
        buildType: 'play', cost: 9, designTarget: 'none',
        reactions: [{ residentId: 'fisher', text: '축제 준비를 맡았더니 다들 제 이름을 알게 됐어요.', mood: 'warm' }],
      },
    ],
  },
  {
    id: 'S25',
    chapter: 'C3',
    order: 6,
    casel: ['social-awareness', 'decision-making'],
    resident: RESIDENTS.traveler,
    tileHint: 'auto',
    locked: true,
    text: [
      '벽화 골목이 유명하다고 해서 왔는데, 저는 볼 수가 없어요.',
      '바닥이 울퉁불퉁하고, 안내는 전부 그림뿐이에요.',
      '보는 것 말고도 이 바다를 느끼는 방법이 분명 있을 텐데요.',
    ],
    emotionHints: ['서운함', '기대'],
    reflectionPrompt: "'보기 좋은' 공간을 만들 때 내가 당연하게 여긴 감각은 무엇이었나요?",
    responses: [
      {
        id: 'r1', label: '♿ 발로 느끼는 안내길', desc: '점자 블록과 평평한 길로 골목 끝 바다까지 이어져요.',
        buildType: 'ramp', cost: 10, designTarget: 'none',
        reactions: [{ residentId: 'traveler', text: '혼자서 바다 앞까지 걸어갔어요. 파도가 발에 닿았어요.', mood: 'warm' }],
      },
      {
        id: 'r2', label: '🪧 소리로 듣는 안내판', desc: '버튼을 누르면 마을 이야기가 소리로 흘러나와요.',
        buildType: 'board', cost: 7, designTarget: 'sign',
        reactions: [
          { residentId: 'traveler', text: '해녀 할머니 목소리로 바다 이야기를 들었어요.', mood: 'warm' },
          { residentId: 'diver', text: '내 목소리가 안내가 되다니, 별일이구먼.', mood: 'warm' },
        ],
      },
      {
        id: 'r3', label: '🎨 만져 보는 입체 벽화', desc: '파도와 물고기를 손끝으로 느낄 수 있게 도드라지게 만든 벽화예요.',
        buildType: 'mural', cost: 9, designTarget: 'mural',
        reactions: [{ residentId: 'traveler', text: '손끝으로 물고기를 만났어요. 길은 아직 조금 무서워요.', mood: 'mixed' }],
      },
    ],
  },
  {
    id: 'S26',
    chapter: 'C3',
    order: 7,
    casel: ['self-awareness', 'self-management'],
    resident: RESIDENTS.me3,
    tileHint: { x: 8, y: 5 },
    final: true,
    text: [
      '바다는 넓은데 나는 가끔 작아지는 기분이 들어요.',
      '파도 소리를 듣고 있으면 복잡한 생각이 조금씩 정리돼요.',
      '내 마음에도 이런 쉼표가 있었으면 좋겠어요.',
    ],
    emotionHints: ['기대', '고마움'],
    reflectionPrompt: '마음이 복잡할 때 나를 다시 편하게 해 주는 것은 무엇인가요?',
    responses: [
      {
        id: 'r1', label: '🌳 파도 소리 정원', desc: '파도 소리를 들으며 쉬는 바닷가 정원이에요.',
        buildType: 'green', cost: 0, designTarget: 'none',
        reactions: [{ residentId: '@warm', text: '여기 앉아 있으면 나도 마음이 넓어져.', mood: 'warm' }],
      },
      {
        id: 'r2', label: '🖼️ 바다 일기 쉼터', desc: '오늘의 마음을 적어 두고 가는 작은 쉼터예요.',
        buildType: 'shelter', cost: 0, designTarget: 'wall',
        reactions: [{ residentId: '@warm', text: '네가 남긴 일기 한 줄에 힘을 얻었어.', mood: 'warm' }],
      },
      {
        id: 'r3', label: '🎨 수평선 벽화', desc: '지금 내 마음의 바다를 색으로 그려요.',
        buildType: 'mural', cost: 0, designTarget: 'mural',
        reactions: [{ residentId: '@warm', text: '이 바다 색깔, 오늘 네 마음이구나.', mood: 'warm' }],
      },
    ],
  },
];
