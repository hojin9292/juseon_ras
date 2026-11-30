// 도시 빌더(서울) 공통 타입 — 경제 모드와 마음 도시 모드가 함께 사용한다.
export type GameMode = 'economy' | 'heart';

export type TileKind = 'grass' | 'river' | 'road' | 'bridge' | 'sand';

/** 건물 외형 커스터마이즈 (마음 도시 모드에서 학생이 칠한 결과) */
export interface BuildingArt {
  /** 건물 틴트에 쓰이는 색 목록 */
  tint?: string[];
  /** 외벽/벽화/안내판 면에 입힐 이미지 (canvas dataUrl) */
  texture?: string;
  /** 텍스처를 입힐 면 */
  target?: 'wall' | 'mural' | 'sign' | 'none';
  /** 같은 buildType 안에서의 변형 (예: 조명 밝기) */
  variant?: string;
}

export interface Building {
  id: string;
  /** 경제 건물 키(house, shop …) 또는 마음 도시 buildType(mural, green …) */
  type: string;
  x: number;
  y: number;
  /** 마음 도시 모드에서 만든 건물이면 true */
  heart?: boolean;
  art?: BuildingArt;
  label?: string;
}

export interface CityState {
  version: 3;
  mode: GameMode;
  width: number;
  height: number;
  tiles: TileKind[];
  buildings: Building[];
  coins: number;
  population: number;
  month: number;
}

export interface Tile {
  x: number;
  y: number;
}
