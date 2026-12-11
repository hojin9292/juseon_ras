import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { buildingName } from './buildings';
import { GameIcon } from '../ui/GameIcon';
import { exportCanvasPng } from './exportFile';
import { FacilityInfo, facilityOverlays } from './FacilityLabels';
import { allowedTiles, buildingAt, nearestAllowedTile, tileAt } from './city';
import { showToast } from './gameStore';
import { gameStore, useGameState } from './useGame';
import { drawCity, T, THEME_BACKDROP } from './render';
import type { Tile, TileKind } from './types';
import type { makeCityScene, SceneCharacter, SceneView } from './three/cityScene.js';

export interface OverlayItem {
  id: string;
  tile: Tile;
  /** 타일 안에서의 세로 오프셋(월드 px). 음수면 위로 */
  dy?: number;
  dx?: number;
  node: ReactNode;
  characterId?: string;
  buildingId?: string;
}

interface Props {
  overlays: OverlayItem[];
  onTileClick: (t: Tile) => void;
  highlightId?: string | null;
  keyboardNavigation?: boolean;
  characters?: SceneCharacter[];
}

interface Cam {
  cx: number;
  cy: number;
  zoom: number;
  angle: number;
}

interface MapDrag {
  id: number;
  x: number;
  y: number;
  moved: boolean;
}

interface PinchState {
  distance: number;
  midX: number;
  midY: number;
}

const MIN_ZOOM = 0.7;
const MAX_ZOOM = 2.3;
const clampZoom = (z: number) => Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, z));

const arrowOffsets: Partial<Record<string, Tile>> = {
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
};

const terrainLabels: Record<TileKind, string> = {
  grass: '풀밭',
  river: '강',
  road: '도로',
  bridge: '다리',
  sand: '모래',
};

const defaultView: SceneView = { zoom: 1, angle: 0 };

function boundedCenter(target: number, length: number, visibleLength: number) {
  const margin = Math.min(length, visibleLength) / 2;
  return Math.max(margin, Math.min(length - margin, target));
}

function screenDelta(cam: Cam, dx: number, dy: number): Tile {
  const cos = Math.cos(-cam.angle);
  const sin = Math.sin(-cam.angle);
  return { x: (dx * cos - dy * sin) / cam.zoom, y: (dx * sin + dy * cos) / cam.zoom };
}

function downloadCityPhoto(canvas: HTMLCanvasElement, chapter: string, isWebGL: boolean) {
  exportCanvasPng(canvas, `마음도시_${chapter}_도시사진.png`, {
    syncCapture: isWebGL,
    onError: () => showToast('도시 사진을 저장하지 못했어요.'),
  });
}

/** 한 도시 상태에서 지도, 타일 조작, 주민 오버레이를 함께 갱신한다. */
export function CityCanvas({ overlays, onTileClick, highlightId = null, keyboardNavigation = false, characters = [] }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const worldRef = useRef<HTMLDivElement>(null);
  const threeCanvas = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<ReturnType<typeof makeCityScene>>(null);
  const viewRef = useRef<SceneView>(defaultView);
  const dragRef = useRef<MapDrag | null>(null);
  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchRef = useRef<PinchState | null>(null);
  const ignoreClick = useRef(false);
  const [dragging, setDragging] = useState(false);
  const pendingPhoto = useRef(false);
  const itemsRef = useRef({ overlays, characters });

  const [threeAvailable, setThreeAvailable] = useState(false);
  const [threePreferred, setThreePreferred] = useState(true);
  const useThree = threeAvailable && threePreferred;
  const useThreeRef = useRef(useThree);
  useThreeRef.current = useThree;
  const camRef = useRef<Cam>({ cx: 0, cy: 0, zoom: 1, angle: 0 });
  const hoverRef = useRef<Tile | null>(null);
  const cursorRef = useRef<Tile | null>(null);
  const cursorFocusRef = useRef(false);
  const [keyboardTile, setKeyboardTile] = useState<Tile | null>(null);
  const keyboardHelpId = useId();
  const highlightRef = useRef<string | null>(highlightId);
  highlightRef.current = highlightId;

  const city = useGameState((s) => s.city);
  const placing = useGameState((s) => s.placing);
  const [showFacilities, setShowFacilities] = useState(true);
  const [inspectedId, inspect] = useState<string | null>(null);
  const inspected = city?.buildings.find(({ id }) => id === inspectedId);
  const buildings = city?.buildings;
  const facilities = useMemo(() => showFacilities && buildings
    ? facilityOverlays(buildings, inspectedId, inspect)
    : [], [buildings, showFacilities, inspectedId]);
  const mapOverlays = [...facilities, ...overlays];
  itemsRef.current = { overlays: mapOverlays, characters };

  const allowed = useMemo(() => {
    if (!placing || !city) return null;
    return allowedTiles(city, placing.center, placing.radius);
  }, [placing, city]);
  const allowedRef = useRef(allowed);
  allowedRef.current = allowed;

  useEffect(() => {
    cursorRef.current = null;
    cursorFocusRef.current = false;
    setKeyboardTile(null);
  }, [placing]);

  useEffect(() => {
    let disposed = false;
    let scene: ReturnType<typeof makeCityScene> = null;
    void import('./three/cityScene.js').then(({ makeCityScene }) => {
      if (disposed || !threeCanvas.current) return;
      scene = makeCityScene(
        threeCanvas.current,
        () => setThreeAvailable(false),
        () => { if (!disposed) setThreeAvailable(true); },
      );
      sceneRef.current = scene;
      setThreeAvailable(Boolean(scene));
    }).catch(() => {
      if (!disposed) setThreeAvailable(false);
    });
    return () => {
      disposed = true;
      sceneRef.current = null;
      scene?.dispose();
    };
  }, []);

  useEffect(() => {
    let raf = 0;
    let cameraSeq = gameStore.get().camera.seq;
    const start = performance.now();
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (document.hidden) return;
      const s = gameStore.get();
      const c = s.city;
      const canvas = canvasRef.current;
      const wrap = wrapRef.current;
      if (!c || !canvas || !wrap) return;
      const cw = wrap.clientWidth;
      const ch = wrap.clientHeight;
      if (!cw || !ch) return;
      if (s.camera.seq !== cameraSeq) {
        cameraSeq = s.camera.seq;
        viewRef.current = { ...viewRef.current, center: undefined };
      }
      const view = viewRef.current;
      const movingByDrag = Boolean(dragRef.current?.moved || pinchRef.current);
      const world = worldRef.current;
      const { overlays, characters } = itemsRef.current;
      const t = now - start;
      const cursor = cursorFocusRef.current ? cursorRef.current : null;
      const photo = pendingPhoto.current && !s.placing;
      pendingPhoto.current = false;
      const scene = useThreeRef.current && sceneRef.current;
      if (scene) {
        scene.render({ width: cw, height: ch }, c, view, {
          time: t, allowed: allowedRef.current, hover: hoverRef.current, cursor,
          highlightId: highlightRef.current, reducedMotion: s.reducedMotion,
          focus: s.camera.focus ?? null, ending: Boolean(s.camera.ending), characters, photo, dragging: movingByDrag,
        });
        if (photo && threeCanvas.current) downloadCityPhoto(threeCanvas.current, c.chapter ?? 'C1', true);
        if (world) {
          world.style.transform = '';
          world.style.setProperty('--inv', '1');
          overlays.forEach((overlay, i) => {
            const item = world.children.item(i) as HTMLElement | null;
            if (!item) return;
            const p = scene.project(overlay.tile, overlay.dx ?? 0, overlay.dy ?? 0, overlay.characterId, overlay.buildingId);
            item.style.left = `${p.x}px`;
            item.style.top = `${p.y}px`;
            item.style.visibility = p.visible === false ? 'hidden' : '';
          });
        }
        return;
      }
      const dpr = window.devicePixelRatio || 1;
      if (canvas.width !== Math.round(cw * dpr) || canvas.height !== Math.round(ch * dpr)) {
        canvas.width = Math.round(cw * dpr);
        canvas.height = Math.round(ch * dpr);
      }
      const W = c.width * T;
      const H = c.height * T;
      const fit = Math.min(cw / W, ch / H) * 0.97;
      const zoom = fit * view.zoom;
      let target: Cam = { cx: W / 2, cy: H / 2, zoom, angle: 0 };
      if (s.camera.ending) {
        const k = s.reducedMotion ? 0 : t / 1000;
        target = {
          cx: W / 2 + Math.cos(k * 0.25) * 40,
          cy: H / 2 + Math.sin(k * 0.25) * 20,
          zoom: zoom * 0.92,
          angle: Math.sin(k * 0.2) * 0.07,
        };
      } else if (s.camera.focus) {
        const z = Math.min(zoom * 1.8, 3);
        const fx = (s.camera.focus.x + 0.5) * T;
        const fy = (s.camera.focus.y + 0.5) * T;
        // 화면 밖으로 넘어가지 않게 중심 제한
        target = {
          cx: boundedCenter(fx, W, cw / z),
          cy: boundedCenter(fy, H, ch / z),
          zoom: z,
          angle: 0,
        };
      }
      if (view.center && !s.camera.ending) {
        target.cx = boundedCenter(W / 2 + view.center.x * T, W, cw / target.zoom);
        target.cy = boundedCenter(H / 2 + view.center.y * T, H, ch / target.zoom);
      }
      const cam = camRef.current;
      if (cam.zoom === 1 && cam.cx === 0) Object.assign(cam, target);
      const k = s.reducedMotion || movingByDrag ? 1 : 0.08;
      cam.cx += (target.cx - cam.cx) * k;
      cam.cy += (target.cy - cam.cy) * k;
      cam.zoom += (target.zoom - cam.zoom) * k;
      cam.angle += (target.angle - cam.angle) * k;

      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = THEME_BACKDROP[c.theme ?? 'spring'] ?? THEME_BACKDROP.spring;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.translate(cw / 2, ch / 2);
      ctx.rotate(cam.angle);
      ctx.scale(cam.zoom, cam.zoom);
      ctx.translate(-cam.cx, -cam.cy);
      drawCity(ctx, c, {
        time: t,
        allowed: allowedRef.current,
        hover: photo ? null : hoverRef.current,
        highlightId: photo ? null : highlightRef.current,
        reducedMotion: s.reducedMotion,
      });
      if (cursor && !photo) {
        const x = cursor.x * T + 2;
        const y = cursor.y * T + 2;
        ctx.strokeStyle = '#173e33';
        ctx.lineWidth = 6;
        ctx.strokeRect(x, y, T - 4, T - 4);
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2;
        ctx.strokeRect(x, y, T - 4, T - 4);
      }
      if (photo) downloadCityPhoto(canvas, c.chapter ?? 'C1', false);
      if (world) {
        overlays.forEach((o, i) => {
          const item = world.children.item(i) as HTMLElement | null;
          if (!item) return;
          item.style.left = `${(o.tile.x + .5) * T + (o.dx ?? 0)}px`;
          item.style.top = `${o.tile.y * T + (o.dy ?? 0)}px`;
          item.style.visibility = '';
        });
        world.style.transform = `translate(${cw / 2}px, ${ch / 2}px) rotate(${cam.angle}rad) scale(${cam.zoom}) translate(${-cam.cx}px, ${-cam.cy}px)`;
        world.style.setProperty('--inv', String(1 / cam.zoom));
      }
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  const toTile = (clientX: number, clientY: number): Tile | null => {
    const wrap = wrapRef.current;
    const c = gameStore.get().city;
    if (!wrap || !c) return null;
    const r = wrap.getBoundingClientRect();
    if (clientX < r.left || clientX >= r.right || clientY < r.top || clientY >= r.bottom) return null;
    if (useThreeRef.current && sceneRef.current) return sceneRef.current.tileAt(clientX - r.left, clientY - r.top);
    const cam = camRef.current;
    const offset = screenDelta(cam, clientX - r.left - r.width / 2, clientY - r.top - r.height / 2);
    const wx = offset.x + cam.cx;
    const wy = offset.y + cam.cy;
    const tx = Math.floor(wx / T);
    const ty = Math.floor(wy / T);
    if (tx < 0 || ty < 0 || tx >= c.width || ty >= c.height) return null;
    return { x: tx, y: ty };
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const onWheel = (event: WheelEvent) => {
      if (gameStore.get().camera.ending) return;
      event.preventDefault();
      // 트랙패드 핀치(ctrlKey)와 일반 마우스 휠 모두 부드럽게 배율 조정
      const unit = event.deltaMode === 1 ? event.deltaY * 16 : event.deltaMode === 2 ? event.deltaY * 120 : event.deltaY;
      const sensitivity = event.ctrlKey ? 0.008 : 0.0018;
      const factor = Math.exp(-unit * sensitivity);
      viewRef.current = { ...viewRef.current, zoom: clampZoom(viewRef.current.zoom * factor) };
    };
    canvas.addEventListener('wheel', onWheel, { passive: false });
    return () => canvas.removeEventListener('wheel', onWheel);
  }, []);

  function applyPanDelta(dx: number, dy: number) {
    const { city } = gameStore.get();
    const wrap = wrapRef.current;
    if (!city || !wrap) return;
    const view = viewRef.current;
    const scene = useThreeRef.current && sceneRef.current;
    if (scene) {
      const center = scene.panBy(dx, dy, view.center);
      if (center) viewRef.current = { ...view, center };
      return;
    }
    const cam = camRef.current;
    const offset = screenDelta(cam, dx, dy);
    const width = city.width * T;
    const height = city.height * T;
    const visibleWidth = wrap.clientWidth / cam.zoom;
    const visibleHeight = wrap.clientHeight / cam.zoom;
    const cx = boundedCenter(view.center ? width / 2 + view.center.x * T : cam.cx, width, visibleWidth);
    const cy = boundedCenter(view.center ? height / 2 + view.center.y * T : cam.cy, height, visibleHeight);
    const x = boundedCenter(cx - offset.x, width, visibleWidth);
    const y = boundedCenter(cy - offset.y, height, visibleHeight);
    viewRef.current = { ...view, center: { x: (x - width / 2) / T, y: (y - height / 2) / T } };
  }

  function startDrag(event: PointerEvent<HTMLCanvasElement>) {
    if (gameStore.get().camera.ending) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    pointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      /* 일부 WebView에서 setPointerCapture가 지원되지 않을 수 있다 */
    }
    if (pointersRef.current.size === 2) {
      const pts = [...pointersRef.current.values()];
      pinchRef.current = {
        distance: Math.max(10, Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y)),
        midX: (pts[0].x + pts[1].x) / 2,
        midY: (pts[0].y + pts[1].y) / 2,
      };
      dragRef.current = null;
      ignoreClick.current = true;
      hoverRef.current = null;
      setDragging(true);
      return;
    }
    if (pointersRef.current.size > 2 || dragRef.current || !event.isPrimary) return;
    ignoreClick.current = false;
    dragRef.current = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: false };
  }

  function moveDrag(event: PointerEvent<HTMLCanvasElement>) {
    if (pointersRef.current.has(event.pointerId)) {
      pointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    }
    if (pinchRef.current && pointersRef.current.size >= 2) {
      const pts = [...pointersRef.current.values()];
      const distance = Math.max(10, Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y));
      const midX = (pts[0].x + pts[1].x) / 2;
      const midY = (pts[0].y + pts[1].y) / 2;
      const ratio = distance / pinchRef.current.distance;
      const dx = midX - pinchRef.current.midX;
      const dy = midY - pinchRef.current.midY;
      pinchRef.current = { distance, midX, midY };
      viewRef.current = { ...viewRef.current, zoom: clampZoom(viewRef.current.zoom * ratio) };
      if (Math.hypot(dx, dy) > 0.5) applyPanDelta(dx, dy);
      return;
    }
    const drag = dragRef.current;
    if (!drag || drag.id !== event.pointerId) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 6) return;
    if (!drag.moved) {
      drag.moved = true;
      hoverRef.current = null;
      setDragging(true);
    }
    drag.x = event.clientX;
    drag.y = event.clientY;
    applyPanDelta(dx, dy);
  }

  function finishDrag(event: PointerEvent<HTMLCanvasElement>) {
    pointersRef.current.delete(event.pointerId);
    if (pinchRef.current) {
      if (pointersRef.current.size < 2) {
        pinchRef.current = null;
        ignoreClick.current = true;
        if (pointersRef.current.size === 1) {
          const [[remainingId, pos]] = pointersRef.current.entries();
          dragRef.current = { id: remainingId, x: pos.x, y: pos.y, moved: true };
        } else {
          dragRef.current = null;
          setDragging(false);
        }
      }
      return;
    }
    const drag = dragRef.current;
    if (drag?.id !== event.pointerId) return;
    dragRef.current = null;
    ignoreClick.current = drag.moved;
    if (drag.moved) setDragging(false);
  }

  const showCursor = (tile: Tile) => {
    cursorRef.current = tile;
    cursorFocusRef.current = true;
    setKeyboardTile(tile);
  };

  const keyboardStart = () => {
    const { city, placing } = gameStore.get();
    if (city && placing) return nearestAllowedTile(city, placing.center, placing.radius) ?? placing.center;
    return { x: 0, y: 0 };
  };

  const activateTile = (tile: Tile) => {
    const { city, tool, placing } = gameStore.get();
    if (keyboardNavigation && city && !tool && !placing) inspect(buildingAt(city, tile.x, tile.y)?.id ?? null);
    onTileClick(tile);
  };

  const onMapKeyDown = (event: KeyboardEvent<HTMLCanvasElement>) => {
    const c = gameStore.get().city;
    if (!c || event.altKey || event.ctrlKey || event.metaKey || event.nativeEvent.isComposing) return;
    const tile = cursorRef.current ?? keyboardStart();
    const offset = arrowOffsets[event.key];
    if (offset) {
      event.preventDefault();
      showCursor({
        x: Math.max(0, Math.min(c.width - 1, tile.x + offset.x)),
        y: Math.max(0, Math.min(c.height - 1, tile.y + offset.y)),
      });
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (!event.repeat) {
        showCursor(tile);
        activateTile(tile);
      }
    } else if (event.key === '+' || event.key === '=') {
      event.preventDefault();
      viewRef.current = { ...viewRef.current, zoom: clampZoom(viewRef.current.zoom * 1.2) };
    } else if (event.key === '-' || event.key === '_') {
      event.preventDefault();
      viewRef.current = { ...viewRef.current, zoom: clampZoom(viewRef.current.zoom / 1.2) };
    } else if (event.key === '0') {
      event.preventDefault();
      viewRef.current = defaultView;
    } else if (event.key === '[' && useThreeRef.current) {
      event.preventDefault();
      viewRef.current = { ...viewRef.current, angle: viewRef.current.angle - Math.PI / 9 };
    } else if (event.key === ']' && useThreeRef.current) {
      event.preventDefault();
      viewRef.current = { ...viewRef.current, angle: viewRef.current.angle + Math.PI / 9 };
    }
  };

  const building = city && keyboardTile ? buildingAt(city, keyboardTile.x, keyboardTile.y) : undefined;
  const terrain = city && keyboardTile ? tileAt(city, keyboardTile.x, keyboardTile.y) : null;
  const tileLabel = building ? building.label ?? buildingName(building.type) : terrain && terrainLabels[terrain];

  return (
    <div
      ref={wrapRef}
      className={`city-wrap ${useThree ? "map-in-three" : ""}`}
      onPointerMove={(e) => {
        if (!dragRef.current?.moved) hoverRef.current = toTile(e.clientX, e.clientY);
      }}
      onPointerLeave={() => {
        hoverRef.current = null;
      }}
    >
      <canvas ref={threeCanvas} className="city-three" hidden={!useThree} aria-hidden="true" />
      <canvas
        ref={canvasRef}
        className={`city-canvas${dragging ? ' is-dragging' : ''}`}
        aria-label="도시 지도"
        role={keyboardNavigation ? 'application' : 'img'}
        tabIndex={keyboardNavigation ? 0 : undefined}
        aria-describedby={keyboardNavigation ? keyboardHelpId : undefined}
        onKeyDown={keyboardNavigation ? onMapKeyDown : undefined}
        onPointerDown={startDrag}
        onPointerMove={moveDrag}
        onPointerUp={(event) => {
          moveDrag(event);
          finishDrag(event);
        }}
        onPointerCancel={finishDrag}
        onLostPointerCapture={finishDrag}
        onFocus={keyboardNavigation ? () => showCursor(cursorRef.current ?? keyboardStart()) : undefined}
        onBlur={keyboardNavigation ? () => {
          cursorFocusRef.current = false;
          setKeyboardTile(null);
        } : undefined}
        onClick={(e) => {
          if (ignoreClick.current) {
            ignoreClick.current = false;
            return;
          }
          const t = toTile(e.clientX, e.clientY);
          if (!t) return;
          if (keyboardNavigation) {
            cursorRef.current = t;
            if (cursorFocusRef.current) showCursor(t);
          }
          activateTile(t);
        }}
      />
      {keyboardNavigation && (
        <>
          <p id={keyboardHelpId} className="sr-only">
            방향키로 이동하고 Enter 또는 스페이스로 건물 정보를 열거나 선택한 건설 도구를 사용합니다.
          </p>
          <p className={keyboardTile ? 'map-keyboard-hint' : 'sr-only'} role="status">
            {keyboardTile && (
              <>
                <b>
                  {keyboardTile.y + 1}행 {keyboardTile.x + 1}열 · {tileLabel}
                  {allowed && (allowed.has(`${keyboardTile.x},${keyboardTile.y}`) ? ' · 설치 가능' : ' · 후보지 아님')}
                </b>
                <span aria-hidden="true">방향키 이동 · Enter 적용</span>
              </>
            )}
          </p>
        </>
      )}
      {inspected && <FacilityInfo building={inspected} onClose={() => inspect(null)} />}
      <div className="city-view-tools" role="group" aria-label="지도 시점">
        {useThree && (
          <>
            <button type="button" onClick={() => { viewRef.current = { ...viewRef.current, angle: viewRef.current.angle - Math.PI / 9 }; }} aria-label="왼쪽으로 회전">↶</button>
            <button type="button" onClick={() => { viewRef.current = { ...viewRef.current, angle: viewRef.current.angle + Math.PI / 9 }; }} aria-label="오른쪽으로 회전">↷</button>
          </>
        )}
        <button type="button" onClick={() => { viewRef.current = { ...viewRef.current, zoom: clampZoom(viewRef.current.zoom * 1.2) }; }} aria-label="지도 확대">+</button>
        <button type="button" onClick={() => { viewRef.current = { ...viewRef.current, zoom: clampZoom(viewRef.current.zoom / 1.2) }; }} aria-label="지도 축소">−</button>
        <button type="button" onClick={() => { viewRef.current = defaultView; }} aria-label="지도 시점 초기화"><GameIcon name="cottage" size={21} /></button>
        <button type="button" className="facility-toggle" aria-pressed={showFacilities} onClick={() => setShowFacilities(!showFacilities)}>시설 이름</button>
        <button type="button" title="도시 사진 저장" aria-label="도시 사진 저장" disabled={!!placing}
          onClick={() => { pendingPhoto.current = true; }}><GameIcon name="camera" size={22} /></button>
        {threeAvailable && <button type="button" onClick={() => setThreePreferred((previous) => !previous)} aria-label={useThree ? '2D 지도로 보기' : '3D 지도로 보기'}>{useThree ? '2D' : '3D'}</button>}
      </div>
      <div className="overlay-layer">
        <div ref={worldRef} className="overlay-world">
          {mapOverlays.map((o) => (
            <div
              key={o.id}
              className="overlay-item"
              style={{ left: (o.tile.x + 0.5) * T + (o.dx ?? 0), top: o.tile.y * T + (o.dy ?? 0) }}
            >
              <div className="overlay-inner">{o.node}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
