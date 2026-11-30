// 경제 모드 건물 정의
export interface EcoBuildingDef {
  key: string;
  name: string;
  emoji: string;
  cost: number;
  /** 수용 인구 */
  pop: number;
  /** 월수입 */
  income: number;
  power: number;
  water: number;
  nature: number;
  color: string;
  roof: string;
  height: number; // 그리기용 상대 높이 (0~1.6)
  buildable: boolean; // 경제 모드 건설 메뉴에 노출 여부
}

export const ECO_BUILDINGS: Record<string, EcoBuildingDef> = {
  house: { key: 'house', name: '주택', emoji: '🏠', cost: 100, pop: 10, income: 20, power: -2, water: -2, nature: 0, color: '#F2E3C6', roof: '#C8553D', height: 0.6, buildable: true },
  apartment: { key: 'apartment', name: '아파트', emoji: '🏢', cost: 300, pop: 40, income: 60, power: -6, water: -6, nature: -2, color: '#D9DEE6', roof: '#7A8699', height: 1.4, buildable: true },
  shop: { key: 'shop', name: '상가', emoji: '🏪', cost: 200, pop: 0, income: 80, power: -3, water: -1, nature: 0, color: '#FCE7A8', roof: '#2A9D8F', height: 0.7, buildable: true },
  factory: { key: 'factory', name: '공장', emoji: '🏭', cost: 400, pop: 0, income: 150, power: -8, water: -4, nature: -10, color: '#B9B2A6', roof: '#5C5552', height: 0.9, buildable: true },
  power: { key: 'power', name: '발전소', emoji: '⚡', cost: 500, pop: 0, income: 0, power: 40, water: -2, nature: -5, color: '#E9D8A6', roof: '#EE9B00', height: 1.0, buildable: true },
  water: { key: 'water', name: '정수장', emoji: '💧', cost: 400, pop: 0, income: 0, power: -3, water: 40, nature: 0, color: '#CDE7F0', roof: '#0A9396', height: 0.6, buildable: true },
  sewage: { key: 'sewage', name: '하수 처리장', emoji: '🚰', cost: 350, pop: 0, income: 0, power: -3, water: 10, nature: 3, color: '#A3B18A', roof: '#588157', height: 0.5, buildable: true },
  park: { key: 'park', name: '공원', emoji: '🌳', cost: 150, pop: 0, income: 0, power: 0, water: -1, nature: 8, color: '#95D5B2', roof: '#2D6A4F', height: 0.1, buildable: true },
  'stairs-park': { key: 'stairs-park', name: '모두의 공원(계단 입구)', emoji: '🏞️', cost: 0, pop: 0, income: 0, power: 0, water: -1, nature: 10, color: '#B7E4C7', roof: '#40916C', height: 0.15, buildable: false },
  'dark-alley': { key: 'dark-alley', name: '어두운 골목', emoji: '🌑', cost: 0, pop: 0, income: 0, power: 0, water: 0, nature: 0, color: '#5A5A6E', roof: '#3A3A4A', height: 0.05, buildable: false },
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
};

export function buildingName(type: string): string {
  return ECO_BUILDINGS[type]?.name ?? HEART_LOOKS[type]?.name ?? type;
}
