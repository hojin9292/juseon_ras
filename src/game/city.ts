import { ECO_BUILDINGS } from './buildings';
import type { Building, CityState, GameMode, TileKind } from './types';

export const MAP_W = 24;
export const MAP_H = 14;

/** 서울 강변을 닮은 기본 지도. 가로로 강이 흐르고 x=11에 다리가 있다. */
export function createTiles(): TileKind[] {
  const tiles: TileKind[] = [];
  for (let y = 0; y < MAP_H; y++) {
    for (let x = 0; x < MAP_W; x++) {
      let t: TileKind = 'grass';
      if (y === 6 || y === 7) t = 'river';
      else if (y === 5 || y === 8) t = 'sand';
      if (y === 4 || y === 9) t = 'road';
      if (x === 11) t = y === 6 || y === 7 ? 'bridge' : 'road';
      tiles.push(t);
    }
  }
  return tiles;
}

let idSeq = 0;
export function newId(prefix = 'b'): string {
  idSeq += 1;
  return `${prefix}${Date.now().toString(36)}${idSeq.toString(36)}`;
}

function b(type: string, x: number, y: number): Building {
  return { id: `p-${type}-${x}-${y}`, type, x, y };
}

/** 두 모드가 공통으로 시작하는 기본 도시 */
export function createCity(mode: GameMode): CityState {
  const buildings: Building[] = [
    // 강 북쪽 주거지
    b('house', 4, 3), b('house', 5, 3), b('house', 6, 2), b('apartment', 8, 1), b('apartment', 9, 1),
    b('house', 2, 2), b('shop', 13, 3), b('shop', 14, 3), b('apartment', 15, 1), b('house', 20, 3), b('power', 23, 13),
    b('house', 21, 2), b('dark-alley', 18, 2), b('dark-alley', 18, 3), b('power', 1, 0), b('water', 22, 0),
    // 강 남쪽
    b('sewage', 6, 11), b('sewage', 7, 11), b('factory', 9, 12), b('house', 14, 11), b('house', 13, 12),
    b('stairs-park', 17, 11), b('stairs-park', 18, 11), b('apartment', 21, 12), b('house', 1, 10),
  ];
  return {
    version: 3,
    mode,
    width: MAP_W,
    height: MAP_H,
    tiles: createTiles(),
    buildings,
    coins: 1500,
    population: 120,
    month: 1,
  };
}

export function tileAt(city: CityState, x: number, y: number): TileKind | null {
  if (x < 0 || y < 0 || x >= city.width || y >= city.height) return null;
  return city.tiles[y * city.width + x];
}

export function buildingAt(city: CityState, x: number, y: number): Building | undefined {
  return city.buildings.find((bd) => bd.x === x && bd.y === y);
}

/** 배치 가능 여부: 풀밭·모래 위, 건물 없음 */
export function canBuild(city: CityState, x: number, y: number): boolean {
  const t = tileAt(city, x, y);
  if (t !== 'grass' && t !== 'sand') return false;
  return !buildingAt(city, x, y);
}

export interface Metrics {
  capacity: number;
  income: number;
  power: number;
  water: number;
  nature: number;
}

export function computeMetrics(city: CityState): Metrics {
  const m: Metrics = { capacity: 0, income: 0, power: 0, water: 0, nature: 50 };
  for (const bd of city.buildings) {
    const def = ECO_BUILDINGS[bd.type];
    if (!def) {
      if (bd.heart) m.nature += 2;
      continue;
    }
    m.capacity += def.pop;
    m.income += def.income;
    m.power += def.power;
    m.water += def.water;
    m.nature += def.nature;
  }
  m.nature = Math.max(0, Math.min(100, m.nature));
  return m;
}

/** 하수 처리장 주변 3칸 안에 주거 건물이 있으면 민원 대상 */
export function sewageComplaint(city: CityState): boolean {
  const homes = city.buildings.filter((bd) => bd.type === 'house' || bd.type === 'apartment');
  return city.buildings
    .filter((bd) => bd.type === 'sewage')
    .some((s) => homes.some((h) => Math.abs(h.x - s.x) <= 3 && Math.abs(h.y - s.y) <= 3));
}

/** 경제 모드 한 달 진행 (순수 함수) */
export function tickMonth(city: CityState): CityState {
  const m = computeMetrics(city);
  const shortage = m.power < 0 || m.water < 0;
  const income = shortage ? Math.floor(m.income / 2) : m.income;
  const growth = Math.ceil((m.capacity - city.population) * 0.15);
  const population = Math.max(0, city.population + (shortage ? Math.min(growth, 0) : growth));
  return { ...city, coins: city.coins + income, population, month: city.month + 1 };
}

export function formatPeriod(month: number): string {
  const y = Math.floor((month - 1) / 12) + 1;
  const mo = ((month - 1) % 12) + 1;
  return `${y}년 ${mo}월`;
}

/** 중심에서 반경 radius 안의 배치 가능 칸. 없으면 반경을 넓혀 찾는다 */
export function allowedTiles(city: CityState, center: { x: number; y: number }, radius: number): Set<string> {
  const set = new Set<string>();
  for (let r = radius; set.size === 0 && r <= radius + 4; r++) {
    for (let y = center.y - r; y <= center.y + r; y++) {
      for (let x = center.x - r; x <= center.x + r; x++) {
        if (Math.hypot(x - center.x, y - center.y) <= r && canBuild(city, x, y)) set.add(`${x},${y}`);
      }
    }
  }
  return set;
}
