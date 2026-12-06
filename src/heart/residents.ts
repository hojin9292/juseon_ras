import type { Resident } from './types';
import { EXPANSION_RESIDENTS, EXPANSION_THANKS } from './expansion';

/** 사연 주인공이 아닌 주민까지 포함한 주민 목록 (모두 역할명) */
export const RESIDENTS: Record<string, Resident> = {
  ...EXPANSION_RESIDENTS,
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
  // 챕터 2 · 학교 앞 골목
  signer: { id: 'signer', title: '수어로 말하는 학생', age: '16세', avatar: 'signer' },
  newparent: { id: 'newparent', title: '한국어를 배우는 학부모', age: '30대', avatar: 'newparent' },
  guard: { id: 'guard', title: '학교 앞 교통 지킴이', age: '70대', avatar: 'guard' },
  quiet: { id: 'quiet', title: '소리에 예민한 학생', age: '15세', avatar: 'quiet' },
  nurse: { id: 'nurse', title: '밤에 일하는 간호사', age: '30대', avatar: 'nurse' },
  youth: { id: 'youth', title: '학교 밖 청소년', age: '17세', avatar: 'youth' },
  me2: { id: 'me2', title: '골목을 걷는 나', age: '나', avatar: 'me' },
  // 챕터 3 · 바닷가 마을
  diver: { id: 'diver', title: '바다에서 일하는 해녀 할머니', age: '70대', avatar: 'diver' },
  sailor: { id: 'sailor', title: '먼 나라에서 온 선원', age: '20대', avatar: 'sailor' },
  innkeeper: { id: 'innkeeper', title: '민박집 주인', age: '50대', avatar: 'innkeeper' },
  lifeguard: { id: 'lifeguard', title: '해변 안전 요원', age: '30대', avatar: 'lifeguard' },
  traveler: { id: 'traveler', title: '눈이 보이지 않는 여행자', age: '40대', avatar: 'traveler' },
  fisher: { id: 'fisher', title: '마을로 돌아온 청년 어부', age: '20대', avatar: 'fisher' },
  me3: { id: 'me3', title: '바다를 바라보는 나', age: '나', avatar: 'me' },
  // 챕터 4 · 겨울 시장 골목
  regular: { id: 'regular', title: '시장 단골 할아버지', age: '80대', avatar: 'regular' },
  single: { id: 'single', title: '혼자 사는 청년', age: '20대', avatar: 'single' },
  vendor: { id: 'vendor', title: '붕어빵 노점 상인', age: '60대', avatar: 'vendor' },
  cleaner: { id: 'cleaner', title: '새벽 환경미화원', age: '50대', avatar: 'cleaner' },
  cafe: { id: 'cafe', title: '새로 문을 연 카페 사장', age: '30대', avatar: 'cafe' },
  dogowner: { id: 'dogowner', title: '강아지와 사는 이웃', age: '40대', avatar: 'dogowner' },
  me4: { id: 'me4', title: '한 해를 돌아보는 나', age: '나', avatar: 'me' },
  neighbor: { id: 'neighbor', title: '이웃 주민', age: '', avatar: 'neighbor' },
};

export function residentTitle(residentId: string): string {
  return RESIDENTS[residentId]?.title ?? '이웃 주민';
}

/** 엔딩에서 각 주민이 건네는 감사 인사 */
export const THANKS: Record<string, string> = {
  ...EXPANSION_THANKS,
  grandma: '내 이야기를 끝까지 들어 줘서 고맙구나.',
  shopkeeper: '물어봐 줘서 고마워요. 그게 시작이었어요.',
  student: '덕분에 이 동네가 조금 덜 낯설어졌어요.',
  rider: '밤길이 덜 무서워졌어요. 고마워요.',
  examinee: '제 사정도 들어 줘서 고마워요.',
  wheelchair: '저를 잊지 않아 줘서 고마워요.',
  parent: '같이 고민해 줘서 든든했어요.',
  me: '나에게도 쉴 자리가 생겼어.',
  signer: '(손을 흔들며) 이제 이 골목에서 제 말이 보여요. 고마워요.',
  newparent: '아이 학교 일을 제가 직접 챙길 수 있게 됐어요. 고맙습니다.',
  guard: '아이들이 먼저 인사해 주더라. 고맙다.',
  quiet: '쉬어 갈 곳이 있다는 것만으로 등굣길이 덜 무서워요.',
  nurse: '낮잠을 푹 잤어요. 아이들 소리도 이제 반가워요.',
  youth: '편하게 있을 곳이 생겼어요. 저도 이 골목 사람이에요.',
  fisher: '이제 회의에서 제 이름을 불러 줘요. 고마워요.',
  dogowner: '우리 강아지도 이 동네 가족으로 봐 줘서 고마워요.',
  me2: '이 골목에서 나도 누군가에게 반가운 얼굴이 될래.',
  diver: '내 바다 이야기를 들어 줘서 고맙다.',
  sailor: '이 마을에서 처음으로 이름을 불러 준 사람이에요. 고마워요.',
  innkeeper: '손님과 이웃이 같이 웃는 여름이었어요.',
  lifeguard: '그늘 한 칸이 큰 힘이 됐어요. 고마워요.',
  traveler: '저도 이 바다를 온몸으로 느꼈어요. 고마워요.',
  me3: '파도 소리를 들으니 마음이 넓어지는 것 같아.',
  regular: '천천히 기다려 준 마음이 고마웠어.',
  single: '이제 인사하는 이웃이 생겼어요. 고마워요.',
  vendor: '이 골목에 내 자리가 아직 있다는 게 고마워.',
  cleaner: '저를 봐 줘서 고마워요. 새벽이 덜 추워요.',
  cafe: '같이 사는 방법을 찾아 줘서 고마워요.',
  me4: '귀 기울이던 한 해, 나도 많이 자랐어.',
};
