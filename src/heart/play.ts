import type { BuildType, HeartSave, Story, StoryResponse } from './types';
import { getStory } from './stories';
import { EXPANSION_PLAY } from './expansion';

export const PLAY_STORIES: Record<string, { line: string; choices: [string, string, string] }> = {
  ...EXPANSION_PLAY,
  S01: { line: '강가에서 냄새가 나요. 다시 산책하고 싶어요.', choices: ['나무길', '강변 벽화', '추억 쉼터'] },
  S02: { line: '벽화는 좋아요. 가게 앞도 깨끗하고 조용하면 좋겠어요.', choices: ['조용히 보기 안내판', '이야기 마당', '쓰레기 모으는 곳'] },
  S03: { line: '이사 온 지 얼마 안 됐어요. 같이 놀 친구가 있었으면 좋겠어요.', choices: ['친구 벤치', '함께 그리는 벽', '농구장'] },
  S04: { line: '밤에 배달하는데 골목이 어두워요. 길이 보이면 좋겠어요.', choices: ['밝은 가로등', '발밑 조명', '밤에 쉬는 곳'] },
  S05: { line: '가로등 빛이 방에 들어와요. 밤에 푹 자고 싶어요.', choices: ['아래로 비추는 등', '빛을 가리는 나무', '이야기 자리'] },
  S06: { line: '공원 입구에 계단만 있어요. 휠체어로도 들어가고 싶어요.', choices: ['완만한 길', '만져 보는 벽화', '낮은 전망대'] },
  S07: { line: '아이들이 뛰어놀 곳이 필요해요. 차를 세울 자리도 있어야 해요.', choices: ['놀이터', '번갈아 쓰는 마당', '지붕 위 정원'] },
  S08: { line: '이번에는 내가 좋아하는 곳을 만들어 볼까?', choices: ['나만의 방', '나의 벽화', '조용한 숲길'] },
  S11: { line: '버스 안내가 소리로만 나와서 놓쳤어요. 눈으로도 안내를 보고 싶어요.', choices: ['글과 그림 안내판', '수어 인사 벽화', '수어 쉼터'] },
  S12: { line: '학교에서 온 편지를 이해하기 어려워요. 알기 쉬운 안내가 필요해요.', choices: ['여러 말 안내판', '함께 배우는 곳', '인사말 벽화'] },
  S13: { line: '길이 좁아서 아이들이 차도로 내려가요. 편하게 길을 건너면 좋겠어요.', choices: ['횡단보도 조명', '넓은 등굣길', '인사 게시판'] },
  S14: { line: '학교 앞이 시끄러워요. 조용한 곳에서 잠깐 쉬고 싶어요.', choices: ['조용한 숲길', '조용한 쉼터', '놀이 광장'] },
  S17: { line: '학교 밖에서도 공부하고 친구를 만나고 싶어요.', choices: ['공부방', '함께 그리는 벽화', '도움 안내판'] },
  S15: { line: '밤에 일하고 낮에 자요. 낮에는 광장 음악 소리가 작으면 좋겠어요.', choices: ['소리 약속 안내판', '소리를 가리는 나무', '약속 모임 마당'] },
  S16: { line: '학교 앞 골목에 나만의 자리를 만들고 싶어요.', choices: ['천천히 걷는 길', '나의 골목 벽화', '마음 게시판'] },
  S21: { line: '바다에 쓰레기가 많아졌어요. 깨끗한 바다에서 일하고 싶어요.', choices: ['바닷가 정원', '해녀 이야기 쉼터', '쓰레기 줍기 안내판'] },
  S22: { line: '배에서 내리면 갈 곳이 없어요. 편하게 쉴 자리가 필요해요.', choices: ['항구 쉼터', '여러 말 안내판', '공 차는 마당'] },
  S23: { line: '밤늦게 폭죽 소리가 커요. 모두 함께 지킬 약속이 있으면 좋겠어요.', choices: ['해변 약속 안내판', '해변 조명', '바다 벽화'] },
  S24: { line: '안전하게 물놀이하길 바라요. 바다가 잘 보이는 그늘도 필요해요.', choices: ['그늘 쉼터', '물놀이 안내판', '물가 조명'] },
  S27: { line: '어르신들에게 바다 일을 배우고, 마을 사람들과 어울리고 싶어요.', choices: ['그물 손질 마당', '의견을 모으는 판', '축제 마당'] },
  S25: { line: '그림으로 된 안내를 볼 수 없어요. 소리나 손으로 바다를 느끼고 싶어요.', choices: ['발로 느끼는 길', '소리 안내판', '만져 보는 벽화'] },
  S26: { line: '파도 소리를 들으며 마음을 쉬게 하고 싶어요.', choices: ['파도 정원', '바다 쉼터', '수평선 벽화'] },
  S31: { line: '기계로 국수 주문하기가 어려워요. 쉽게 주문하고 싶어요.', choices: ['그림 주문판', '도움받는 자리', '추억 벽화'] },
  S32: { line: '이사 온 동네에 아는 사람이 없어요. 인사할 친구를 만나고 싶어요.', choices: ['함께 밥 먹는 곳', '나눔 게시판', '산책 모임 숲길'] },
  S33: { line: '붕어빵을 팔던 자리가 사라져요. 시장에서 계속 일하고 싶어요.', choices: ['노점 이야기 벽화', '지붕 장터', '노점 약속판'] },
  S34: { line: '새벽 청소를 할 때 손이 얼어요. 손을 녹일 곳이 필요해요.', choices: ['따뜻한 쉼터', '새벽길 조명', '고마움 게시판'] },
  S37: { line: '눈이 오면 산책할 곳이 없어요. 강아지와 함께 걷고 싶어요.', choices: ['강아지 놀이터', '산책 약속 안내판', '눈길 숲길'] },
  S35: { line: '장터에 줄이 길어서 가게 입구를 막아요. 걸어갈 길을 비워 두면 좋겠어요.', choices: ['줄 서는 곳 표시', '상인 모임 마당', '화분 길'] },
  S36: { line: '겨울 동네에 내 마음이 따뜻해지는 곳을 만들고 싶어요.', choices: ['내 이야기 벽화', '따뜻한 쉼터', '겨울 등불 길'] },
};

export function playLabel(story: Story, response: StoryResponse) {
  return PLAY_STORIES[story.id]?.choices[story.responses.indexOf(response)] ?? response.label;
}

export const STICKERS: BuildType[] = ['green', 'mural', 'shelter', 'light', 'ramp', 'play', 'board'];

export function earnedStickers(save: HeartSave): Set<BuildType> {
  const earned = new Set<BuildType>(save.stickers);
  for (const round of save.rounds) {
    const type = getStory(round.storyId)?.responses.find(({ id }) => id === round.responseId)?.buildType;
    if (type) earned.add(type);
  }
  return earned;
}
