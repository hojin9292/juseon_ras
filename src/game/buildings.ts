// 기본 도시(배경) 건물 정의 — 챕터 지도에 미리 놓이는 건물들
export interface BaseBuildingDef {
  key: string;
  name: string;
  emoji: string;
  color: string;
  roof: string;
  height: number; // 2D 그리기용 상대 높이 (0~1.6)
}

export const BASE_BUILDINGS: Record<string, BaseBuildingDef> = {
  house: { key: 'house', name: '주택', emoji: '🏠', color: '#F2E3C6', roof: '#C8553D', height: 0.6 },
  apartment: { key: 'apartment', name: '아파트', emoji: '🏢', color: '#D9DEE6', roof: '#7A8699', height: 1.4 },
  shop: { key: 'shop', name: '상가', emoji: '🏪', color: '#FCE7A8', roof: '#2A9D8F', height: 0.7 },
  school: { key: 'school', name: '학교', emoji: '🏫', color: '#F1DDBF', roof: '#9A5B45', height: 1.0 },
  market: { key: 'market', name: '시장 노점', emoji: '🧺', color: '#F4C98B', roof: '#B5523B', height: 0.45 },
  factory: { key: 'factory', name: '공장', emoji: '🏭', color: '#B9B2A6', roof: '#5C5552', height: 0.9 },
  power: { key: 'power', name: '발전소', emoji: '⚡', color: '#E9D8A6', roof: '#EE9B00', height: 1.0 },
  water: { key: 'water', name: '정수장', emoji: '💧', color: '#CDE7F0', roof: '#0A9396', height: 0.6 },
  sewage: { key: 'sewage', name: '하수 처리장', emoji: '🚰', color: '#A3B18A', roof: '#588157', height: 0.5 },
  park: { key: 'park', name: '공원', emoji: '🌳', color: '#95D5B2', roof: '#2D6A4F', height: 0.1 },
  'stairs-park': { key: 'stairs-park', name: '모두의 공원(계단 입구)', emoji: '🏞️', color: '#B7E4C7', roof: '#40916C', height: 0.15 },
  'dark-alley': { key: 'dark-alley', name: '어두운 골목', emoji: '🌑', color: '#5A5A6E', roof: '#3A3A4A', height: 0.05 },
  'camp-tent': { key: 'camp-tent', name: '캠핑 텐트', emoji: '⛺', color: '#F3CF93', roof: '#C2763D', height: 0.48 },
  greenhouse: { key: 'greenhouse', name: '온실', emoji: '🌷', color: '#CFE5D9', roof: '#77AC91', height: 0.77 },
  train: { key: 'train', name: '무지개 기차', emoji: '🚂', color: '#EDAD73', roof: '#B9503B', height: 0.55 },
  observatory: { key: 'observatory', name: '천문대', emoji: '🔭', color: '#DBCBC6', roof: '#6577A7', height: 0.92 },
};

// 마음 도시 모드 buildType 기본 외형 (heart/types.ts의 BuildType과 키를 맞춘다)
export const HEART_LOOKS: Record<string, { name: string; emoji: string; base: string; accent: string }> = {
  mural: { name: '벽화', emoji: '🎨', base: '#F3EDE2', accent: '#E9C46A' },
  green: { name: '숲·나무', emoji: '🌳', base: '#74C69D', accent: '#2D6A4F' },
  shelter: { name: '쉼터', emoji: '🏡', base: '#FFF1E6', accent: '#F4A261' },
  light: { name: '조명', emoji: '💡', base: '#FFE8A3', accent: '#F6BD60' },
  ramp: { name: '경사로', emoji: '♿', base: '#D6D6D6', accent: '#8ECAE6' },
  play: { name: '놀이 공간', emoji: '🛝', base: '#FFD6A5', accent: '#E63946' },
  board: { name: '안내판', emoji: '🪧', base: '#FAF3DD', accent: '#6D597A' },
  planter: { name: '화단', emoji: '🌷', base: '#C18A65', accent: '#568468' },
  deck: { name: '나무 마루', emoji: '🪑', base: '#C4986F', accent: '#738D7E' },
};

export function buildingName(type: string): string {
  return BASE_BUILDINGS[type]?.name ?? HEART_LOOKS[type]?.name ?? type;
}

export const FACILITIES: Record<string, { color: string; feature: string; function: string }> = {
  factory: { color: '#a64535', feature: '벽돌 작업동과 줄무늬 굴뚝', function: '제품을 만드는 일터입니다. 소음과 연기가 주변 주민의 생활에 영향을 줄 수 있습니다.' },
  power: { color: '#ad7023', feature: '주황색 변압기와 송전탑', function: '도시의 전력을 공급합니다. 꼭 필요하지만 가까이 살고 싶어 하는 사람은 적습니다.' },
  water: { color: '#237990', feature: '파란 급수탑과 직사각형 여과지', function: '취수한 물을 여과해 도시에서 쓸 수 있는 물로 공급합니다.' },
  sewage: { color: '#426752', feature: '초록색 원형 침전조 두 개와 연결 배관', function: '사용한 물을 처리합니다. 주거지 가까이에 들어서면 악취 민원이 생길 수 있습니다.' },
};
