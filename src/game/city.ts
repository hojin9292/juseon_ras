import { MAP_H, MAP_W, mapLayout } from './maps';
import { isRecord } from './storage';
import type { Building, CityState, TileKind } from './types';

export { MAP_H, MAP_W } from './maps';

let idSeq = 0;
export function newId(prefix = 'b'): string {
  idSeq += 1;
  return `${prefix}${Date.now().toString(36)}${idSeq.toString(36)}`;
}

/** 챕터의 기본 도시 (지도·배경 건물·계절 테마) */
export function createCity(chapter = 'C1'): CityState {
  const layout = mapLayout(chapter);
  return {
    version: 3,
    mode: 'heart',
    width: MAP_W,
    height: MAP_H,
    tiles: layout.tiles,
    buildings: layout.buildings as Building[],
    chapter,
    theme: layout.theme,
  };
}

const terrain = new Set<TileKind>(['grass', 'sand', 'river', 'road', 'bridge']);

export function isImageDataUrl(value: unknown): value is string {
  return typeof value === 'string' && /^data:image\/[a-z0-9.+-]+;base64,/i.test(value);
}

export function isValidCity(city: unknown): city is CityState {
  if (!isRecord(city)) return false;
  const { version, width, height, tiles, buildings, theme } = city;
  if (version !== 3 || typeof width !== 'number' || typeof height !== 'number'
      || !Number.isSafeInteger(width) || !Number.isSafeInteger(height) || width < 1 || height < 1
      || !Array.isArray(tiles) || tiles.length !== width * height || !tiles.every((kind) => terrain.has(kind))
      || !Array.isArray(buildings)) return false;
  if (theme !== undefined && !['spring', 'summer', 'autumn', 'winter'].some((season) => theme === season)) return false;

  const seen = new Set<string>();
  return buildings.every((building) => {
    if (!isRecord(building)) return false;
    const { id, type, x, y, art, project, label } = building;
    if (typeof id !== 'string' || !id || seen.has(id) || typeof type !== 'string'
        || typeof x !== 'number' || !Number.isInteger(x) || x < 0 || x >= width
        || typeof y !== 'number' || !Number.isInteger(y) || y < 0 || y >= height
        || (label !== undefined && typeof label !== 'string')) return false;
    seen.add(id);
    if (art !== undefined && (!isRecord(art)
        || (art.tint !== undefined && (!Array.isArray(art.tint) || !art.tint.every((color) => typeof color === 'string' && /^#[\da-f]{6}$/i.test(color))))
        || (art.texture !== undefined && art.texture !== '' && !isImageDataUrl(art.texture))
        || (art.caption !== undefined && typeof art.caption !== 'string'))) return false;
    return project === undefined || (isRecord(project) && typeof project.id === 'string'
      && typeof project.step === 'number' && Number.isInteger(project.step) && project.step >= 0);
  });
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

/** 중심에서 반경 radius 안의 배치 가능 칸. 없으면 반경을 넓혀 찾는다 */
export function allowedTiles(city: CityState, center: { x: number; y: number }, radius: number): Set<string> {
  const set = new Set<string>();
  for (let r = radius; set.size === 0 && r <= radius + 4; r++) {
    for (let y = Math.max(0, center.y - r); y <= Math.min(city.height - 1, center.y + r); y++) {
      for (let x = Math.max(0, center.x - r); x <= Math.min(city.width - 1, center.x + r); x++) {
        if (Math.hypot(x - center.x, y - center.y) <= r && canBuild(city, x, y)) set.add(`${x},${y}`);
      }
    }
  }
  return set;
}

export function nearestAllowedTile(city: CityState, center: { x: number; y: number }, radius: number) {
  const tiles = [...allowedTiles(city, center, radius)].map((key) => {
    const [x, y] = key.split(',').map(Number);
    return { x, y, distance: Math.hypot(x - center.x, y - center.y) };
  });
  tiles.sort((a, b) => a.distance - b.distance || a.y - b.y || a.x - b.x);
  return tiles[0];
}
