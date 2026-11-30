import type { Emotion } from './types';

export const EMOTIONS = [
  { key: '서운함', emoji: '🥺', color: '#8FA8D8', desc: '기대했던 만큼 마음을 받지 못했을 때' },
  { key: '짜증', emoji: '😤', color: '#E07A5F', desc: '불편한 일이 계속 반복될 때' },
  { key: '불안', emoji: '😟', color: '#B8A1D9', desc: '무슨 일이 생길까 걱정될 때' },
  { key: '외로움', emoji: '😶', color: '#7FB3C8', desc: '곁에 아무도 없다고 느낄 때' },
  { key: '무력감', emoji: '😞', color: '#9E9E9E', desc: '내가 할 수 있는 게 없다고 느낄 때' },
  { key: '기대', emoji: '🙂', color: '#F2C14E', desc: '앞으로 좋아질 거라 믿을 때' },
  { key: '고마움', emoji: '🥰', color: '#F4A6B8', desc: '누군가의 마음이 전해졌을 때' },
] as const;

export function emotionInfo(key: Emotion) {
  return EMOTIONS.find((e) => e.key === key) ?? EMOTIONS[0];
}

/** 디자인 에디터 팔레트 (색채 학습 연결) */
export const WARM_COLORS = ['#E63946', '#F4A261', '#F6BD60', '#E9C46A', '#F28482', '#D4A373'];
export const COOL_COLORS = ['#457B9D', '#1D3557', '#2A9D8F', '#8ECAE6', '#A8DADC', '#6D597A'];
export const NEUTRAL_COLORS = ['#FFFFFF', '#222222', '#9E9E9E'];

export const COLOR_FEELINGS: Record<string, string> = {
  '#E63946': '빨강 · 열정·강한 마음',
  '#F4A261': '주황 · 따뜻함·활기',
  '#F6BD60': '노랑 · 밝음·기대',
  '#E9C46A': '황금빛 · 포근함·여유',
  '#F28482': '분홍 · 다정함·설렘',
  '#D4A373': '흙빛 · 편안함·소박함',
  '#457B9D': '파랑 · 차분함·믿음',
  '#1D3557': '남색 · 차분함·깊음',
  '#2A9D8F': '청록 · 회복·안정',
  '#8ECAE6': '하늘 · 시원함·자유',
  '#A8DADC': '민트 · 맑음·쉼',
  '#6D597A': '보라 · 고요함·생각',
  '#FFFFFF': '흰색 · 비움·새로움',
  '#222222': '검정 · 무거움·단단함',
  '#9E9E9E': '회색 · 담담함·중간',
};

export const ALL_COLORS = [...WARM_COLORS, ...COOL_COLORS, ...NEUTRAL_COLORS];
