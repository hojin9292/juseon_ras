import type { Building, CityTheme, TileKind } from './types';

/** 모든 챕터 지도는 같은 크기를 쓴다 (좌표계·카메라 공통) */
export const MAP_W = 24;
export const MAP_H = 14;

export interface MapLayout {
  theme: CityTheme;
  tiles: TileKind[];
  buildings: Building[];
}

function b(type: string, x: number, y: number, label?: string): Building {
  return { id: `p-${type}-${x}-${y}`, type, x, y, ...(label ? { label } : {}) };
}

function grid(paint: (x: number, y: number) => TileKind): TileKind[] {
  const tiles: TileKind[] = [];
  for (let y = 0; y < MAP_H; y++) for (let x = 0; x < MAP_W; x++) tiles.push(paint(x, y));
  return tiles;
}

/** 챕터 1 · 강변 마을 (봄): 가로로 강이 흐르고 x=11에 다리 */
function riverside(): MapLayout {
  const tiles = grid((x, y) => {
    let t: TileKind = 'grass';
    if (y === 6 || y === 7) t = 'river';
    else if (y === 5 || y === 8) t = 'sand';
    if (y === 4 || y === 9) t = 'road';
    if (x === 11) t = y === 6 || y === 7 ? 'bridge' : 'road';
    return t;
  });
  const buildings = [
    b('house', 4, 3), b('house', 5, 3), b('house', 6, 2), b('apartment', 8, 1), b('apartment', 9, 1),
    b('house', 2, 2), b('shop', 13, 3, '강변 상점'), b('shop', 14, 3, '강변 상점'), b('apartment', 15, 1), b('house', 20, 3), b('power', 23, 13),
    b('house', 21, 2), b('dark-alley', 18, 2), b('dark-alley', 18, 3), b('power', 1, 0), b('water', 22, 0),
    b('sewage', 6, 11), b('sewage', 7, 11), b('factory', 9, 12), b('house', 14, 11), b('house', 13, 12),
    b('stairs-park', 17, 11), b('stairs-park', 18, 11), b('apartment', 21, 12), b('house', 1, 10),
  ];
  return { theme: 'spring', tiles, buildings };
}

/** 챕터 2 · 학교 앞 골목 (가을): 격자 골목과 가운데 운동장 */
function schoolStreet(): MapLayout {
  const tiles = grid((x, y) => {
    if (y === 4 || y === 10 || x === 7 || x === 16) return 'road';
    if (x >= 9 && x <= 14 && y >= 6 && y <= 8) return 'sand';
    return 'grass';
  });
  const buildings = [
    b('school', 10, 2, '학교'), b('school', 11, 2, '학교'), b('school', 12, 2, '학교'),
    b('shop', 6, 3, '문구점'), b('shop', 8, 3, '분식집'), b('shop', 17, 3, '편의점'), b('shop', 15, 3, '학원'),
    b('apartment', 19, 1), b('apartment', 20, 1), b('apartment', 22, 1), b('apartment', 21, 2),
    b('house', 1, 1), b('house', 2, 2), b('house', 4, 1), b('house', 5, 2), b('house', 1, 6), b('house', 2, 7), b('house', 4, 8),
    b('house', 18, 6), b('house', 20, 6), b('house', 22, 7), b('house', 9, 12), b('house', 11, 12), b('house', 13, 13),
    b('house', 19, 12), b('house', 21, 12), b('house', 3, 12),
    b('park', 14, 12), b('park', 15, 13), b('stairs-park', 22, 9), b('dark-alley', 5, 6),
  ];
  return { theme: 'autumn', tiles, buildings };
}

/** 챕터 3 · 바닷가 마을 (여름): 남쪽은 바다, 모래사장, 선착장 */
function seaside(): MapLayout {
  const tiles = grid((x, y) => {
    if (x === 12 && (y === 11 || y === 12)) return 'bridge';
    if (y >= 11) return 'river';
    if (x === 12 && y <= 10) return 'road';
    if (y === 10) return 'sand';
    if (y === 3 || y === 8) return 'road';
    return 'grass';
  });
  const buildings = [
    b('house', 1, 1), b('house', 3, 1), b('house', 5, 2), b('house', 8, 1), b('house', 9, 2), b('house', 14, 1),
    b('house', 16, 2), b('house', 18, 1), b('house', 21, 1), b('house', 22, 2),
    b('house', 2, 5), b('house', 4, 6), b('house', 6, 5), b('house', 17, 6), b('house', 22, 5),
    b('shop', 10, 7, '횟집'), b('shop', 14, 7, '민박'), b('shop', 15, 9, '편의점'), b('shop', 19, 4, '민박'),
    b('market', 9, 9, '수산시장'), b('market', 10, 9, '수산시장'), b('market', 5, 9), b('market', 6, 9),
    b('park', 20, 6), b('park', 21, 6), b('water', 23, 0),
  ];
  return { theme: 'summer', tiles, buildings };
}

/** 챕터 4 · 겨울 시장 골목 (겨울): 눈 덮인 동네 한가운데 시장 골목 */
function winterMarket(): MapLayout {
  const tiles = grid((x, y) => {
    if (x === 5 || x === 18 || y === 3 || y === 11) return 'road';
    if (y === 7 && x >= 6 && x <= 17) return 'sand';
    return 'grass';
  });
  const buildings = [
    b('market', 7, 6), b('market', 9, 6), b('market', 11, 6), b('market', 13, 6), b('market', 15, 6),
    b('market', 8, 8), b('market', 10, 8), b('market', 14, 8), b('market', 16, 8),
    b('shop', 6, 5, '국숫집'), b('shop', 12, 5, '카페'), b('shop', 16, 5, '떡집'),
    b('apartment', 20, 1), b('apartment', 21, 1), b('apartment', 22, 2), b('apartment', 20, 5), b('apartment', 22, 6),
    b('house', 1, 1), b('house', 2, 2), b('house', 3, 1), b('house', 7, 1), b('house', 9, 2), b('house', 11, 1),
    b('house', 14, 2), b('house', 16, 1), b('house', 1, 6), b('house', 2, 8), b('house', 3, 5), b('house', 20, 9),
    b('house', 22, 9), b('house', 8, 13), b('house', 10, 12), b('house', 13, 13), b('house', 15, 12), b('house', 2, 13),
    b('park', 3, 12), b('park', 23, 12), b('stairs-park', 21, 13), b('dark-alley', 3, 9),
  ];
  return { theme: 'winter', tiles, buildings };
}

const LAYOUTS: Record<string, () => MapLayout> = {
  C1: riverside,
  C2: schoolStreet,
  C3: seaside,
  C4: winterMarket,
};

export function mapLayout(chapterId: string): MapLayout {
  return (LAYOUTS[chapterId] ?? riverside)();
}
