import type { CityState, Tile } from '../types';

export interface SceneCharacter {
  id: string;
  tile: Tile;
  active?: boolean;
}

export interface SceneView {
  zoom: number;
  angle: number;
  /** 지도 중앙을 기준으로 한 타일 단위의 시점. */
  center?: Tile;
}

export interface SceneOptions {
  time: number;
  allowed: Set<string> | null;
  hover: Tile | null;
  cursor: Tile | null;
  highlightId: string | null;
  reducedMotion: boolean;
  focus: Tile | null;
  ending: boolean;
  characters: SceneCharacter[];
  photo?: boolean;
  dragging?: boolean;
}

interface CityScene {
  render(size: { width: number; height: number }, city: CityState, view: SceneView, options: SceneOptions): void;
  project(tile: Tile, dx: number, dy: number, residentId?: string, buildingId?: string): { x: number; y: number; visible?: boolean };
  tileAt(x: number, y: number): Tile | null;
  panBy(dx: number, dy: number, previous?: Tile): Tile | null;
  dispose(): void;
}

export function makeCityScene(
  canvas: HTMLCanvasElement,
  onContextLost: () => void,
  onContextRestored?: () => void,
): CityScene | null;
