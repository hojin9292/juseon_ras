import type { CityState, Tile } from '../types';

export interface SceneCharacter {
  id: string;
  tile: Tile;
  active?: boolean;
}

export interface SceneView {
  zoom: number;
  angle: number;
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
}

interface CityScene {
  render(size: { width: number; height: number }, city: CityState, view: SceneView, options: SceneOptions): void;
  project(tile: Tile, dx: number, dy: number, residentId?: string, buildingId?: string): { x: number; y: number };
  tileAt(x: number, y: number): Tile | null;
  dispose(): void;
}

export function makeCityScene(canvas: HTMLCanvasElement, onContextLost: () => void): CityScene | null;
