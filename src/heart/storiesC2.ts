import { RESIDENTS } from './residents';
import type { Story } from './types';

/**
 * 챕터 2 · 학교 앞 골목 (가을)
 * - S15(S14-r3가 염)는 locked: 활기찬 광장이 만든 새 불편
 * - S16은 챕터 마지막 (나를 위한 공간)
 */
export const STORIES_C2: Story[] = [
  {
    id: 'S11',
    chapter: 'C2',
    order: 1,
    casel: ['social-awareness'],
    resident: RESIDENTS.signer,
    tileHint: { x: 8, y: 6 },
    text: [
      '버스 노선이 바뀌었다는 안내가 방송으로만 나와서 저는 몰랐어요.',
      "친구가 뒤에서 불렀는데 대답을 안 했다고 '무시한다'는 오해를 받았어요.",
      '수어로 "안녕" 한마디만 해 주는 사람이 있어도 하루가 달라져요.',
    ],
    emotionHints: ['외로움', '짜증'],
    reflectionPrompt: '말이 소리로만 오가는 곳에서, 수어를 쓰는 학생은 무엇을 놓치고 있었을까요?',
    responses: [
      {
        id: 'r1', label: '🪧 보이는 버스 안내판', desc: '도착 정보와 노선 변경을 글자와 그림으로 보여 줘요.',
        buildType: 'board', cost: 6, designTarget: 'sign',
        reactions: [{ residentId: 'signer', text: '버스가 바뀐 걸 처음으로 제때 알았어요!', mood: 'warm' }],
      },
      {
        id: 'r2', label: '🎨 손으로 인사하는 벽화', desc: '수어 인사말을 그림으로 그린 벽화예요.',
        buildType: 'mural', cost: 8, designTarget: 'mural',
        reactions: [
          { residentId: 'signer', text: "벽화를 본 친구가 수어로 '안녕'을 해 줬어요.", mood: 'warm' },
          { residentId: 'guard', text: '나도 손 인사 하나 배웠단다.', mood: 'warm' },
        ],
      },
      {
        id: 'r3', label: '🏡 수어 동아리 쉼터', desc: '누구나 와서 수어를 배우고 쉬는 작은 쉼터예요.',
        buildType: 'shelter', cost: 12, designTarget: 'wall',
        reactions: [{ residentId: 'signer', text: '좋아요. 그런데 버스 안내는 아직 들리기만 해요.', mood: 'mixed' }],
      },
    ],
  },
  {
    id: 'S12',
    chapter: 'C2',
    order: 2,
    casel: ['social-awareness', 'relationship'],
    resident: RESIDENTS.newparent,
    tileHint: { x: 12, y: 9 },
    text: [
      '가정통신문이 한국어로만 와서 준비물을 몰라 아이가 혼났어요.',
      '학부모 모임에 가도 말이 빨라서 구석에 앉아만 있다가 와요.',
      '우리 아이가 저 때문에 부끄러워할까 봐 걱정돼요.',
    ],
    emotionHints: ['불안', '외로움'],
    reflectionPrompt: '학부모가 걱정한 건 언어 문제였을까요, 아니면 다른 것이었을까요?',
    responses: [
      {
        id: 'r1', label: '🪧 그림·여러 언어 알림판', desc: '학교 소식과 준비물을 그림과 여러 언어로 알려요.',
        buildType: 'board', cost: 6, designTarget: 'sign',
        reactions: [{ residentId: 'newparent', text: '준비물을 그림으로 보니 바로 알겠어요.', mood: 'warm' }],
      },
      {
        id: 'r2', label: '🏡 함께 배우는 부모 사랑방', desc: '부모들이 서로의 말을 배우며 차를 마시는 곳이에요.',
        buildType: 'shelter', cost: 12, designTarget: 'wall',
        reactions: [
          { residentId: 'newparent', text: '저도 고향 음식 만드는 법을 알려 줬어요. 처음으로 웃었어요.', mood: 'warm' },
          { residentId: 'neighbor', text: '덕분에 저도 새로운 인사말을 배웠어요.', mood: 'warm' },
        ],
      },
      {
        id: 'r3', label: '🎨 세계 인사말 벽화', desc: '여러 나라 인사말을 담은 알록달록한 벽화예요.',
        buildType: 'mural', cost: 8, designTarget: 'mural',
        reactions: [{ residentId: 'newparent', text: '예뻐요. 그런데 가정통신문은 여전히 어려워요.', mood: 'mixed' }],
      },
    ],
  },
  {
    id: 'S13',
    chapter: 'C2',
    order: 3,
    casel: ['relationship', 'decision-making'],
    resident: RESIDENTS.guard,
    tileHint: { x: 14, y: 5 },
    text: [
      '아침마다 혼자 깃발을 들고 아이들 길을 건너게 해.',
      '인도가 좁아서 아이들이 자꾸 차도로 내려가니 가슴이 철렁하지.',
      '바쁘니까 그렇겠지만, 인사 한마디 없이 지나가면 조금 쓸쓸해.',
    ],
    emotionHints: ['서운함', '불안'],
    reflectionPrompt: '매일 보는 사람인데도 잘 보이지 않았던 사람은 누구였나요?',
    responses: [
      {
        id: 'r1', label: '💡 밝은 횡단보도 조명', desc: '이른 아침과 저녁에도 길 건너는 아이들이 잘 보여요.',
        buildType: 'light', cost: 8, designTarget: 'none',
        reactions: [{ residentId: 'guard', text: '아이들이 멀리서도 잘 보여서 마음이 놓여.', mood: 'warm' }],
      },
      {
        id: 'r2', label: '♿ 넓은 등굣길 보도', desc: '좁은 인도를 넓히고 턱을 낮춰 모두 안전하게 걸어요.',
        buildType: 'ramp', cost: 11, designTarget: 'none',
        reactions: [
          { residentId: 'guard', text: '이제 아이들이 차도로 안 내려가.', mood: 'warm' },
          { residentId: 'quiet', text: '사람이 덜 부딪혀서 걷기 편해요.', mood: 'warm' },
        ],
      },
      {
        id: 'r3', label: '🪧 고마워요 인사 게시판', desc: '학생들이 지킴이에게 감사 쪽지를 붙이는 판이에요.',
        buildType: 'board', cost: 5, designTarget: 'sign',
        reactions: [{ residentId: 'guard', text: '쪽지 읽는 재미가 생겼어. 길은 여전히 좁지만.', mood: 'mixed' }],
      },
    ],
  },
  {
    id: 'S14',
    chapter: 'C2',
    order: 4,
    casel: ['self-management', 'social-awareness'],
    resident: RESIDENTS.quiet,
    tileHint: { x: 19, y: 8 },
    text: [
      '하굣길 확성기 소리와 북적이는 사람들 때문에 귀를 막게 돼요.',
      "친구들은 제가 '유난 떤다'고 해요.",
      '조용한 곳에서 잠깐만 쉬면 다시 괜찮아지는데, 그런 곳이 없어요.',
    ],
    emotionHints: ['불안', '서운함'],
    reflectionPrompt: '같은 소리가 누군가에게는 더 크게 느껴진다는 걸 어떻게 존중할 수 있을까요?',
    responses: [
      {
        id: 'r1', label: '🌳 소리를 줄이는 숲길', desc: '나무와 덤불로 소음을 줄인 조용한 샛길이에요.',
        buildType: 'green', cost: 10, designTarget: 'none',
        reactions: [{ residentId: 'quiet', text: '이 길로 오면 숨이 편해져요.', mood: 'warm' }],
      },
      {
        id: 'r2', label: '🏡 잠깐 쉬어 가는 조용한 쉼터', desc: '혼자 있어도 괜찮은, 소리가 작아지는 작은 방이에요.',
        buildType: 'shelter', cost: 9, designTarget: 'wall',
        reactions: [{ residentId: 'quiet', text: '5분만 쉬면 다시 친구들한테 갈 수 있어요.', mood: 'warm' }],
      },
      {
        id: 'r3', label: '🛝 모두의 활기찬 광장', desc: '학생들이 모여 놀고 공연도 하는 넓은 광장이에요.',
        buildType: 'play', cost: 8, designTarget: 'none',
        reactions: [{ residentId: 'quiet', text: '다들 즐거워 보여서 좋은데, 저는 더 멀리 돌아가요.', mood: 'mixed' }],
        unlocksStoryId: 'S15',
      },
    ],
  },
  {
    id: 'S17',
    chapter: 'C2',
    order: 5,
    casel: ['self-awareness', 'social-awareness'],
    resident: RESIDENTS.youth,
    tileHint: { x: 2, y: 9 },
    text: [
      '학교를 그만둔 뒤로 학교 앞을 지나가기가 싫어요.',
      "낮에 도서관에 가면 '학생이 수업 시간에 왜 왔니?'라는 질문부터 받아요.",
      '저도 공부하고 싶고, 그냥 편하게 있을 곳이 필요할 뿐이에요.',
    ],
    emotionHints: ['외로움', '불안'],
    reflectionPrompt: "'학생이라면 지금 학교에 있어야 한다'는 생각이 누군가를 밀어내고 있지는 않았을까요?",
    responses: [
      {
        id: 'r1', label: '🏡 누구나 오는 낮 시간 공부방', desc: '나이와 소속을 묻지 않고 쓰는 조용한 공부방이에요.',
        buildType: 'shelter', cost: 11, designTarget: 'wall',
        reactions: [{ residentId: 'youth', text: '아무것도 묻지 않아서 오래 있을 수 있었어요.', mood: 'warm' }],
      },
      {
        id: 'r2', label: '🎨 함께 그리는 골목 벽화 작업장', desc: '학생과 동네 청소년이 함께 벽화를 그리는 작업장이에요.',
        buildType: 'mural', cost: 9, designTarget: 'mural',
        reactions: [
          { residentId: 'youth', text: '제 그림 실력을 칭찬받았어요. 다음 주에 또 오래요.', mood: 'warm' },
          { residentId: 'signer', text: '같이 그리면서 수어도 조금 알려 줬어요.', mood: 'warm' },
        ],
      },
      {
        id: 'r3', label: '🪧 청소년 지원 안내판', desc: '상담·배움터 정보를 모아 둔 안내판이에요.',
        buildType: 'board', cost: 5, designTarget: 'sign',
        reactions: [{ residentId: 'youth', text: '정보는 고마워요. 그래도 아직 갈 곳은 없어요.', mood: 'mixed' }],
      },
    ],
  },
  {
    id: 'S15',
    chapter: 'C2',
    order: 6,
    casel: ['relationship', 'decision-making'],
    resident: RESIDENTS.nurse,
    tileHint: 'auto',
    locked: true,
    text: [
      '광장이 생긴 뒤로 저녁 늦게까지 음악 소리가 나요.',
      '저는 밤새 병원에서 일하고 낮에 자야 하는데 잠을 못 자요.',
      '아이들이 노는 게 싫은 건 아니에요. 저도 쉴 수 있었으면 해요.',
    ],
    emotionHints: ['짜증', '무력감'],
    reflectionPrompt: '모두에게 좋아 보이는 공간도 누군가에게는 불편일 수 있어요. 그때 무엇을 먼저 해야 할까요?',
    responses: [
      {
        id: 'r1', label: '🪧 광장 이용 시간 약속판', desc: '소리를 줄여야 하는 시간을 함께 정해 붙여요.',
        buildType: 'board', cost: 5, designTarget: 'sign',
        reactions: [{ residentId: 'nurse', text: '조금 나아졌지만 지키지 않는 날도 있어요.', mood: 'mixed' }],
      },
      {
        id: 'r2', label: '🌳 소리 막는 나무 울타리', desc: '광장과 집 사이에 두꺼운 나무 울타리를 심어요.',
        buildType: 'green', cost: 10, designTarget: 'none',
        reactions: [{ residentId: 'nurse', text: '창문을 닫으면 조용해요. 고마워요.', mood: 'warm' }],
      },
      {
        id: 'r3', label: '🗣️ 광장 약속 만들기 마당', desc: '학생과 주민이 모여 광장 규칙을 함께 정하는 자리예요.',
        buildType: 'shelter', cost: 12, designTarget: 'wall',
        reactions: [
          { residentId: 'nurse', text: '학생들이 먼저 소리를 줄이자고 해 줬어요.', mood: 'warm' },
          { residentId: 'quiet', text: '저도 처음으로 회의에서 말했어요.', mood: 'warm' },
        ],
      },
    ],
  },
  {
    id: 'S16',
    chapter: 'C2',
    order: 7,
    casel: ['self-awareness'],
    resident: RESIDENTS.me2,
    tileHint: { x: 4, y: 5 },
    final: true,
    text: [
      '매일 지나는 이 골목에서 나는 늘 바빴어요.',
      '이어폰을 끼고 걸으면 아무도 말을 걸지 않아 편하기도 했어요.',
      '오늘은 이 골목의 다른 이야기들이 들려요. 나는 어떤 사람으로 기억되고 싶을까요?',
    ],
    emotionHints: ['기대', '고마움'],
    reflectionPrompt: '학교 앞 골목에서 내가 듣고 싶은 말, 또는 건네고 싶은 말은 무엇인가요?',
    responses: [
      {
        id: 'r1', label: '🌳 천천히 걷는 산책길', desc: '서두르지 않고 주변을 둘러보며 걷는 길이에요.',
        buildType: 'green', cost: 0, designTarget: 'none',
        reactions: [{ residentId: '@warm', text: '천천히 걸으니 네 얼굴이 보이더라.', mood: 'warm' }],
      },
      {
        id: 'r2', label: '🎨 내가 그린 골목 벽화', desc: '내가 이 골목에 남기고 싶은 마음을 그려요.',
        buildType: 'mural', cost: 0, designTarget: 'mural',
        reactions: [{ residentId: '@warm', text: '이 그림 보고 오늘 기분이 좋아졌어.', mood: 'warm' }],
      },
      {
        id: 'r3', label: '🪧 오늘의 한 줄 게시판', desc: '지나가는 누구나 한 줄씩 마음을 남기는 판이에요.',
        buildType: 'board', cost: 0, designTarget: 'sign',
        reactions: [{ residentId: '@warm', text: '네가 쓴 한 줄에 답장을 남겼어.', mood: 'warm' }],
      },
    ],
  },
];
