import type { Resident } from './types';

/** 아바타 에셋 키 → 이모지 (이미지 에셋 대신 이모지 사용) */
export const AVATARS: Record<string, string> = {
  grandma: '👵',
  shopkeeper: '🧑‍🍳',
  student: '🧒',
  rider: '🛵',
  examinee: '📚',
  wheelchair: '🧑‍🦽',
  parent: '👩‍👧',
  stroller: '👨‍🍼',
  driver: '🚗',
  me: '🙋',
  neighbor: '🧑',
};

/** 사연 주인공이 아닌 주민까지 포함한 주민 목록 (모두 역할명) */
export const RESIDENTS: Record<string, Resident> = {
  grandma: { id: 'grandma', title: '강변 할머니', age: '70대', avatar: 'grandma' },
  shopkeeper: { id: 'shopkeeper', title: '1층 가게 주인', age: '40대', avatar: 'shopkeeper' },
  student: { id: 'student', title: '전학 온 중학생', age: '14세', avatar: 'student' },
  rider: { id: 'rider', title: '야간 배달 기사', age: '30대', avatar: 'rider' },
  examinee: { id: 'examinee', title: '고3 수험생', age: '18세', avatar: 'examinee' },
  wheelchair: { id: 'wheelchair', title: '휠체어를 타는 주민', age: '50대', avatar: 'wheelchair' },
  parent: { id: 'parent', title: '어린 아이를 키우는 부모', age: '30대', avatar: 'parent' },
  stroller: { id: 'stroller', title: '유모차 부모', age: '30대', avatar: 'stroller' },
  driver: { id: 'driver', title: '운전하는 이웃', age: '40대', avatar: 'driver' },
  me: { id: 'me', title: '이 도시를 만든 나', age: '나', avatar: 'me' },
  neighbor: { id: 'neighbor', title: '이웃 주민', age: '', avatar: 'neighbor' },
};

export function avatarOf(residentId: string): string {
  const r = RESIDENTS[residentId];
  return AVATARS[r?.avatar ?? 'neighbor'] ?? '🧑';
}

export function residentTitle(residentId: string): string {
  return RESIDENTS[residentId]?.title ?? '이웃 주민';
}

/** 엔딩에서 각 주민이 건네는 감사 인사 */
export const THANKS: Record<string, string> = {
  grandma: '내 이야기를 끝까지 들어 줘서 고맙구나.',
  shopkeeper: '물어봐 줘서 고마워요. 그게 시작이었어요.',
  student: '덕분에 이 동네가 조금 덜 낯설어졌어요.',
  rider: '밤길이 덜 무서워졌어요. 고마워요.',
  examinee: '제 사정도 들어 줘서 고마워요.',
  wheelchair: '저를 잊지 않아 줘서 고마워요.',
  parent: '같이 고민해 줘서 든든했어요.',
  me: '나에게도 쉴 자리가 생겼어.',
};
