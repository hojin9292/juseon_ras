import type { Chapter } from './chapters';
import type { BuildType, Resident, Story, StoryResponse } from './types';

type Choice = [label: string, type: BuildType, reaction: string];
type Encounter = {
  resident: string;
  avatar: string;
  lines: [string, string, string];
  choices: [Choice, Choice, Choice];
};
type NewChapterId = Extract<Chapter['id'], 'C5' | 'C6' | 'C7' | 'C8' | 'C9' | 'C10'>;

const ENCOUNTERS: Record<NewChapterId, [Encounter, Encounter, Encounter, Encounter, Encounter]> = {
  C5: [
    {
      resident: '첫 캠핑을 온 아이', avatar: 'student',
      lines: ['솔숲에서 텐트로 돌아가는 길을 자꾸 놓쳐요.', '나무가 비슷하게 생겨 어느 길로 왔는지 헷갈렸어요.', '동물 그림이 있으면 기억하기 쉬울 것 같아요.'],
      choices: [['동물 길 벽화', 'mural', '여우 그림을 따라 텐트를 찾았어요!'], ['텐트 그림 안내판', 'board', '텐트 그림을 보고 따라갔어요.'], ['솔방울 약속 쉼터', 'shelter', '친구랑 여기서 만나기로 했어요.']],
    },
    {
      resident: '솔숲을 돌보는 이웃', avatar: 'guard',
      lines: ['산책길 안쪽에서 어린 솔나무가 자라고 있어요.', '새 벽화를 구경하던 친구들이 어른 나무 사이로 들어왔어요.', '나무가 자라는 자리는 비워 두고 싶어요.'],
      choices: [['솔나무 지킴 그림판', 'board', '그림을 보고 어린 나무 곁을 돌아가네요.'], ['나무를 둘러 가는 길', 'ramp', '새 길이 생겨서 어린 나무가 다치지 않아요.'], ['솔방울 구경터', 'shelter', '이 자리에서 숲을 구경하면 되겠어요.']],
    },
    {
      resident: '새소리를 듣는 아이', avatar: 'quiet',
      lines: ['새가 노래하는 소리를 듣고 싶어요.', '친구가 많은 곳에서는 여러 소리가 섞여 새소리를 놓쳐요.', '가만히 앉아 기다리면 새가 다시 노래해요.'],
      choices: [['조용한 숲길', 'green', '오늘은 새가 두 번이나 노래했어요.'], ['새 관찰 쉼터', 'shelter', '앉아서 기다리니 나뭇가지가 흔들렸어요.'], ['새 발자국 벽화', 'mural', '친구와 나란히 발자국 그림을 따라갔어요.']],
    },
    {
      resident: '밤 캠핑장을 돕는 이웃', avatar: 'nurse',
      lines: ['밤이 되면 공용 물통이 잘 안 보여요.', '너무 밝으면 텐트에서 자는 친구가 눈이 부셔요.', '물통 쪽만 찾아갈 수 있으면 좋겠어요.'],
      choices: [['발밑 캠핑등', 'light', '텐트 쪽은 조용하고 길은 잘 보여요.'], ['반짝 물방울 안내판', 'board', '물방울 그림을 보고 물통을 찾았어요.'], ['캠핑 모임 쉼터', 'shelter', '이제 물을 마시고 여기에 앉아 쉬어요.']],
    },
    {
      resident: '숲을 여행하는 나', avatar: 'me',
      lines: ['솔바람 숲에 내가 좋아하는 자리를 만들어요.', '친구와 본 솔방울과 새가 기억나요.', '친구가 다시 와도 알아볼 곳이면 좋겠어요.'],
      choices: [['나의 숲 벽화', 'mural', '숲의 추억이 그림에 남았어요.'], ['폭신한 솔숲 쉼터', 'shelter', '나무 사이에 포근한 자리가 생겼어요.'], ['별 보는 캠핑터', 'light', '밤에도 내가 만든 자리가 보여요.']],
    },
  ],
  C6: [
    {
      resident: '휠체어로 놀러 온 친구', avatar: 'wheelchair',
      lines: ['친구들은 언덕 위에 있어요. 경사가 가팔라 같이 못 올라가요.', '언덕을 돌아가는 길은 중간에 턱이 있어요.', '같은 입구에서 친구를 기다리고 싶어요.'],
      choices: [['무지개 경사로', 'ramp', '친구와 나란히 놀이터에 갔어요!'], ['언덕 아래 놀이 마당', 'play', '이번엔 친구들이 아래로 놀러 왔어요.'], ['입구 약속 벽화', 'mural', '친구와 만날 곳이 생겼어요.']],
    },
    {
      resident: '언덕에 온 아기 부모', avatar: 'stroller',
      lines: ['새 경사로까지 아기를 데려왔어요.', '언덕을 오르는 동안 잠깐 쉬고 싶을 때가 있어요.', '길을 지나가는 사람에게 자리를 내 주면서 쉬고 싶어요.'],
      choices: [['중간 그늘 쉼터', 'shelter', '길 옆 그늘에서 잠깐 쉬었어요.'], ['쉬는 곳 그림판', 'board', '앉을 수 있는 곳을 찾았어요.'], ['무지개 나무길', 'green', '나무 그늘을 따라 천천히 올라왔어요.']],
    },
    {
      resident: '손으로 그리는 아이', avatar: 'signer',
      lines: ['친구들과 함께 그릴 큰 벽이 있으면 좋겠어요.', '손으로 그린 모양을 보며 같이 놀 수 있어요.', '친구마다 원하는 색이 달라 재미있어요.'],
      choices: [['손모양 벽화', 'mural', '손 그림을 나란히 그리니 무지개가 됐어요.'], ['그림 약속판', 'board', '다음에 그릴 모양을 그림으로 골랐어요.'], ['그림 놀이 마당', 'play', '바닥 모양을 따라 뛰어 봤어요.']],
    },
    {
      resident: '그늘을 찾는 아이', avatar: 'youth',
      lines: ['그네를 오래 타면 땀이 나요. 잠깐 쉬고 다시 놀고 싶어요.', '뜨거운 미끄럼틀 옆에는 나무가 없어요.', '친구가 노는 모습이 보이는 곳이면 좋아요.'],
      choices: [['그네 옆 나무 그늘', 'green', '그늘에 앉아 친구를 기다렸어요.'], ['땀 식히는 쉼터', 'shelter', '물 한 모금 마시고 다시 놀았어요.'], ['그늘 쪽 놀이마당', 'play', '이번에는 시원한 쪽에서 놀 수 있어요.']],
    },
    {
      resident: '언덕 위의 나', avatar: 'me',
      lines: ['언덕 위에 내가 제일 좋아하는 놀이를 만들어요.', '친구와 봤던 무지개 색을 써도 좋아요.', '내가 만든 곳에서 같이 놀아 볼까요?'],
      choices: [['나만의 무지개 놀이터', 'play', '내가 만든 놀이터에서 친구와 만났어요.'], ['무지개 추억 벽화', 'mural', '언덕에 내가 고른 무지개 색이 남았어요.'], ['구름 쉼터', 'shelter', '언덕 위에서 구름을 구경해요.']],
    },
  ],
  C7: [
    {
      resident: '연못을 산책하는 친구', avatar: 'student',
      lines: ['해 질 무렵이면 연못 옆 길이 잘 안 보여요.', '돌멩이가 물가에 있는지 길에 있는지 헷갈렸어요.', '발을 딛는 곳만 환하게 보이면 좋겠어요.'],
      choices: [['작은 발밑 등불', 'light', '저녁에도 길 끝이 보여요.'], ['물가 그림 울타리', 'board', '그림을 보고 물가에서 한 발짝 물러나요.'], ['연꽃 그림 벽화', 'mural', '연꽃 그림에서 친구를 만났어요.']],
    },
    {
      resident: '연못을 살피는 이웃', avatar: 'grandma',
      lines: ['등불이 켜진 뒤에도 개구리는 밤에 나와요.', '물 위가 너무 환한 곳에선 개구리를 보기 어려워요.', '어두운 물가와 걷는 길이 둘 다 있으면 좋겠어요.'],
      choices: [['개구리 풀숲', 'green', '풀 아래서 개구리가 다시 울어요.'], ['아래를 비추는 등', 'light', '물가가 어두워지고 걷는 길만 보여요.'], ['밤 연못 안내판', 'board', '친구들이 그림을 보고 조용히 지나가네요.']],
    },
    {
      resident: '다리를 건너는 여행자', avatar: 'traveler',
      lines: ['다리 양쪽 길이 서로 비슷하게 느껴져요.', '발밑이 달라지면 어느 쪽에 왔는지 알 수 있어요.', '연못 소리를 들으며 천천히 건너고 싶어요.'],
      choices: [['발끝 무늬 길', 'ramp', '발밑의 무늬가 바뀌어서 길을 찾았어요.'], ['파도 촉감 벽화', 'mural', '손끝으로 다른 무늬를 만났어요.'], ['연못 소리 쉼터', 'shelter', '앉아서 물소리를 들으니 편안해요.']],
    },
    {
      resident: '아이와 연꽃을 보러 온 부모', avatar: 'parent',
      lines: ['아이와 돌다리 앞에서 연꽃을 보고 싶어요.', '물이 가까워지니 아이가 조금 무서워해요.', '물에서 조금 떨어져서도 연꽃을 잘 볼 수 있으면 좋겠어요.'],
      choices: [['연꽃 앞 작은 전망대', 'shelter', '물에서 떨어진 자리에서 아이와 꽃을 봤어요.'], ['연꽃 보러 가는 길', 'ramp', '안전한 길 끝에서 연꽃이 보여요.'], ['연꽃 모양 놀이마당', 'play', '아이가 그림 속 징검다리를 따라 놀아요.']],
    },
    {
      resident: '등불을 켜는 나', avatar: 'me',
      lines: ['연못에 내가 만든 색을 비춰요.', '오늘 본 빛, 꽃, 개구리를 떠올려요.', '물가를 산책할 때 이 자리가 생각날 거예요.'],
      choices: [['나의 등불 정원', 'light', '연못 곁에 내가 만든 빛이 켜졌어요.'], ['나의 연꽃 벽화', 'mural', '연꽃 사이에 내 그림을 붙였어요.'], ['개구리 꿈 쉼터', 'shelter', '개구리 소리를 들으며 쉬는 자리가 생겼어요.']],
    },
  ],
  C8: [
    {
      resident: '꽃씨를 나누는 정원사', avatar: 'grandma',
      lines: ['꽃씨를 담은 통들이 닮아서 자주 섞여요.', '꽃이 피기 전엔 무슨 씨인지 알아보기 어려워요.', '꽃의 모양을 그려 두면 좋겠어요.'],
      choices: [['꽃 그림 안내판', 'board', '그림을 보고 원하는 꽃씨를 찾았어요.'], ['꽃씨 그림 벽화', 'mural', '친구들이 좋아하는 꽃을 손으로 가리켜요.'], ['꽃씨를 나누는 쉼터', 'shelter', '꽃씨를 차근차근 나누었어요.']],
    },
    {
      resident: '꽃 향기를 맡는 친구', avatar: 'quiet',
      lines: ['새 그림 안내판을 따라 향기 나는 꽃을 찾았어요.', '꽃이 한꺼번에 모인 곳은 향이 너무 진해요.', '향을 골라 맡고 잠깐 쉬면 좋겠어요.'],
      choices: [['향이 다른 꽃길', 'green', '향이 다른 곳을 천천히 걸어 봤어요.'], ['향이 옅은 쉼터', 'shelter', '꽃에서 떨어진 자리에서 쉴 수 있어요.'], ['향기 모양 안내판', 'board', '진한 향과 옅은 향을 골라 봤어요.']],
    },
    {
      resident: '작은 화분을 키우는 친구', avatar: 'signer',
      lines: ['내 화분 옆에 친구들 화분도 놓고 싶어요.', '우리 화분은 흙과 크기가 서로 달라요.', '우리 모두의 화분을 찾기 쉬운 자리면 좋아요.'],
      choices: [['우리 화분 정원', 'green', '우리 화분이 나란히 자라요.'], ['화분 색 벽화', 'mural', '내 화분과 같은 색을 벽에서 찾았어요.'], ['화분을 만나는 마루', 'shelter', '앉아서 친구 화분을 천천히 봤어요.']],
    },
    {
      resident: '물뿌리개를 나르는 이웃', avatar: 'wheelchair',
      lines: ['화분을 돌보는데 구석까지 물을 옮기기 어려워요.', '바퀴가 걸리지 않고 돌 수 있는 곳이 있으면 좋겠어요.', '친구에게 물뿌리개를 건네고 싶어요.'],
      choices: [['물뿌리개 산책길', 'ramp', '물을 들고 돌아가기도 쉬워요.'], ['물통 찾기 안내판', 'board', '가까운 곳에서 바로 물을 채웠어요.'], ['꽃밭 마루', 'shelter', '여기서 친구에게 물뿌리개를 건넸어요.']],
    },
    {
      resident: '정원을 꾸미는 나', avatar: 'me',
      lines: ['내가 좋아하는 꽃을 온실에 남겨요.', '동그란 꽃, 뾰족한 꽃, 상상 속 꽃도 좋아요.', '어떤 색이든 내가 고를 수 있어요.'],
      choices: [['나의 상상 꽃 벽화', 'mural', '내가 만든 꽃이 계절마다 여기 피어요.'], ['나의 꽃길', 'green', '오늘은 내가 만든 꽃길로 걸어요.'], ['꽃잎 쉼터', 'shelter', '좋아하는 꽃을 보며 쉴 수 있어요.']],
    },
  ],
  C9: [
    {
      resident: '먼 나라에서 온 여행자', avatar: 'sailor',
      lines: ['기차역에 처음 왔어요. 버스를 타려면 어디로 가야 해요?', '안내판 글을 읽기 어려워요.', '버스 그림을 따라가면 찾을 수 있을 것 같아요.'],
      choices: [['버스 그림 안내판', 'board', '버스 그림이 보이자 바로 길을 찾았어요.'], ['색깔 길 벽화', 'mural', '무지개 길을 따라 버스 쪽으로 갔어요.'], ['역 앞 약속 쉼터', 'shelter', '여기서 먼저 온 친구와 만났어요.']],
    },
    {
      resident: '안내하는 역무원', avatar: 'guard',
      lines: ['새 그림판에서 만나기로 한 친구들이 많아요.', '기차에서 사람이 내리면 만나는 사람과 지나는 사람이 겹쳐요.', '어디쯤에서 기다리면 좋을지 함께 정해요.'],
      choices: [['별 모양 약속 벽화', 'mural', '별 아래에서 친구가 기다리고 있어요.'], ['지나가는 넓은 길', 'ramp', '기다리는 친구 옆을 편하게 지나요.'], ['역 앞 기다림 쉼터', 'shelter', '기차가 도착할 때까지 앉아 있어요.']],
    },
    {
      resident: '소리를 들으며 걷는 친구', avatar: 'traveler',
      lines: ['역 앞에는 기차, 버스, 사람 소리가 한꺼번에 들려요.', '발바닥으로 길을 확인하면 덜 헷갈려요.', '천천히 찾아가고 싶어요.'],
      choices: [['발로 찾는 역 앞 길', 'ramp', '모양이 다른 바닥을 따라 왔어요.'], ['소리 낮은 나무길', 'green', '조용한 나무 쪽에서 쉬었어요.'], ['역 앞 소리 쉼터', 'shelter', '다시 들을 준비가 될 때까지 앉았어요.']],
    },
    {
      resident: '우산 가게 이웃', avatar: 'vendor',
      lines: ['비가 오면 우산을 접는 곳에서 물이 많이 떨어져요.', '기차를 기다리는 친구가 미끄러져요.', '지붕 아래에서 우산을 접을 곳이 있으면 좋겠어요.'],
      choices: [['우산 접는 지붕', 'shelter', '비를 맞지 않고 우산을 접어요.'], ['빗방울 그림 안내판', 'board', '우산을 접는 곳을 멀리서 찾았어요.'], ['빗물 피하는 길', 'ramp', '젖은 곳을 피해 걷기 좋아요.']],
    },
    {
      resident: '기차 여행을 떠나는 나', avatar: 'me',
      lines: ['기차를 타면 가 보고 싶은 곳을 떠올려요.', '동네에서 주운 색을 모아 여행 그림을 그려요.', '역 앞에서 누구나 구경할 수 있어요.'],
      choices: [['나의 기차 여행 벽화', 'mural', '역에 내가 만든 여행 그림이 걸렸어요.'], ['기차 구경 마당', 'play', '기차를 기다리며 친구와 놀아요.'], ['나의 출발 안내판', 'board', '내가 만든 그림에서 여행을 시작해요.']],
    },
  ],
  C10: [
    {
      resident: '별을 기다리는 아이', avatar: 'student',
      lines: ['하늘은 좋은데 가로등이 너무 밝아서 별이 잘 안 보여요.', '가로등이 없으면 돌아가는 길이 무서워요.', '발밑만 살짝 보일 수 있을까요?'],
      choices: [['은은한 별길 조명', 'light', '발밑은 보이고 하늘에서 별도 찾았어요!'], ['별자리 그림 벽화', 'mural', '벽 그림에서 내 하늘에 뜬 별을 찾았어요.'], ['별 구경 쉼터', 'shelter', '어둠에 눈이 익을 때까지 앉아서 별을 기다렸어요.']],
    },
    {
      resident: '밤길을 누비는 지킴이', avatar: 'rider',
      lines: ['새로 생긴 등은 예뻐요. 그런데 굽은 길에서는 앞이 잘 안 보여요.', '조금만 더 가면 길이 두 갈래로 나뉘어요.', '갈림길만 쉽게 알 수 있으면 좋겠어요.'],
      choices: [['별 화살표 안내판', 'board', '갈림길에서 망설이지 않고 걸어갔어요.'], ['발끝 별 타일 길', 'ramp', '발밑 무늬가 달라져서 갈림길을 알았어요.'], ['갈림길 나무 쉼터', 'green', '나무를 돌아 나올 때 갈림길이 보여요.']],
    },
    {
      resident: '별 망원경을 보는 친구', avatar: 'wheelchair',
      lines: ['앉은 자리에서는 망원경이 너무 높아서 보기 어려워요.', '바퀴를 굴려 바로 앞까지 갈 수 있으면 좋겠어요.', '친구가 보던 별을 나도 보고 싶어요.'],
      choices: [['망원경 오르는 길', 'ramp', '친구와 같은 별을 봤어요.'], ['낮은 별빛 전망대', 'shelter', '앉은 높이에서 하늘을 오래 봤어요.'], ['만져 보는 별자리 벽화', 'mural', '손끝으로 점과 점을 이어 봤어요.']],
    },
    {
      resident: '유성을 그리는 친구', avatar: 'quiet',
      lines: ['친구마다 다른 별을 봤대요. 친구가 본 별도 보고 싶어요.', '망원경으로 본 모양을 다 기억하기 어려워요.', '점 하나씩 찍어 같이 별자리를 만들어요.'],
      choices: [['우리 별자리 벽화', 'mural', '친구 점과 내 점을 잇자 새로운 별이 됐어요.'], ['별점 놀이 마당', 'play', '점에서 점으로 걸어 별자리를 만들었어요.'], ['별 그림 모아 보는 쉼터', 'shelter', '서로 본 하늘을 그림으로 나눴어요.']],
    },
    {
      resident: '열 동네를 여행한 나', avatar: 'me',
      lines: ['우리가 꾸민 동네를 밤하늘에 모아요.', '내가 가장 좋아했던 곳에 별을 찍어요.', '친구와 다시 놀러 가고 싶은 곳을 남겨요.'],
      choices: [['나의 별자리 벽화', 'mural', '열 동네가 내 그림 속에서 반짝여요.'], ['별빛 여행 놀이터', 'play', '우리가 고른 별을 따라 다시 여행해요.'], ['여행을 기억하는 집', 'shelter', '열 동네를 떠올리는 나만의 자리를 만들었어요.']],
    },
  ],
};

const SPOTS = [{ x: 5, y: 5 }, 'auto', { x: 11, y: 6 }, { x: 18, y: 8 }, { x: 12, y: 10 }] as const;
const TARGETS: Record<BuildType, StoryResponse['designTarget']> = {
  mural: 'mural', green: 'sign', shelter: 'wall', light: 'sign', ramp: 'sign', play: 'sign', board: 'sign',
};
const COST: Record<BuildType, number> = { mural: 8, green: 7, shelter: 10, light: 6, ramp: 8, play: 10, board: 5 };
const SYMBOLS: Record<BuildType, string> = { mural: '🎨', green: '🌳', shelter: '🏡', light: '💡', ramp: '♿', play: '🛝', board: '🪧' };

export const EXPANSION_RESIDENTS: Record<string, Resident> = {};
export const EXPANSION_THANKS: Record<string, string> = {};

export const EXPANSION_STORIES = Object.entries(ENCOUNTERS).flatMap(([chapter, encounters]) => encounters.map((entry, index): Story => {
  const id = `S${chapter.slice(1)}0${index + 1}`;
  const resident = { id, title: entry.resident, age: index === 4 ? '나' : '', avatar: entry.avatar };
  EXPANSION_RESIDENTS[id] = resident;
  EXPANSION_THANKS[id] = entry.choices[0][2];
  // The first encounter's marked choice opens the second encounter.
  return {
    id, chapter, order: index + 1, resident, tileHint: chapter === 'C7' && index === 2 ? { x: 6, y: 8 } : SPOTS[index],
    locked: index === 1, final: index === 4,
    casel: [index === 4 ? 'self-awareness' : 'social-awareness'],
    text: entry.lines,
    emotionHints: ['기대', '고마움'],
    reflectionPrompt: '어떤 점이 편해졌나요? 함께 이용하는 친구를 떠올려요.',
    responses: entry.choices.map(([label, buildType, text], choice) => ({
      id: `r${choice + 1}`, label: `${SYMBOLS[buildType]} ${label}`, desc: text,
      buildType, cost: COST[buildType], designTarget: TARGETS[buildType],
      variant: buildType === 'light' ? 'angled' : undefined,
      unlocksStoryId: index === 0 && choice === 0 ? `S${chapter.slice(1)}02` : undefined,
      reactions: [{ residentId: id, text, mood: 'warm' }],
    })),
  };
}));

export const EXPANSION_PLAY = Object.fromEntries(Object.entries(ENCOUNTERS).flatMap(([chapter, encounters]) =>
  encounters.map(({ lines, choices }, index) => [
    `S${chapter.slice(1)}0${index + 1}`, { line: lines[0], choices: choices.map(([label]) => label) as [string, string, string] },
  ]),
));
