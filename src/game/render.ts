import { BASE_BUILDINGS, HEART_LOOKS } from './buildings';
import type { Building, CityState, Tile } from './types';

export const T = 48; // 타일 한 칸의 월드 픽셀 크기

const imageCache = new Map<string, HTMLImageElement>();
/** dataUrl 텍스처를 Image로 캐시. 로드 전에는 null */
export function getTexture(src: string | undefined): HTMLImageElement | null {
  if (!src) return null;
  let img = imageCache.get(src);
  if (!img) {
    img = new Image();
    img.src = src;
    imageCache.set(src, img);
  }
  return img.complete && img.naturalWidth > 0 ? img : null;
}

const TILE_COLORS: Record<string, string> = {
  grass: '#A7D676',
  sand: '#EAD7A1',
  river: '#5DA9E9',
  road: '#8E9196',
  bridge: '#B08968',
};

/** 2D 지도의 챕터 계절 색 (풀밭·모래만 바뀐다) */
const THEME_TILES: Record<string, Partial<Record<string, string>>> = {
  autumn: { grass: '#C9B676', sand: '#E2C595' },
  summer: { grass: '#9CCB6E', sand: '#F0DDAE', river: '#3F9BD6' },
  winter: { grass: '#E9EDEA', sand: '#CFC8BA' },
};

export interface DrawOptions {
  time: number;
  allowed: Set<string> | null;
  hover: Tile | null;
  highlightId: string | null;
  reducedMotion: boolean;
}

export function drawCity(ctx: CanvasRenderingContext2D, city: CityState, o: DrawOptions) {
  // 1) 바닥 타일
  for (let y = 0; y < city.height; y++) {
    for (let x = 0; x < city.width; x++) {
      const t = city.tiles[y * city.width + x];
      const px = x * T;
      const py = y * T;
      ctx.fillStyle = THEME_TILES[city.theme ?? '']?.[t] ?? TILE_COLORS[t];
      ctx.fillRect(px, py, T, T);
      if (t === 'grass' && (x + y) % 2 === 0) {
        ctx.fillStyle = 'rgba(255,255,255,0.06)';
        ctx.fillRect(px, py, T, T);
      }
      if (t === 'river') {
        ctx.strokeStyle = 'rgba(255,255,255,0.45)';
        ctx.lineWidth = 2;
        const off = o.reducedMotion ? 0 : Math.sin(o.time / 700 + x * 0.6) * 4;
        ctx.beginPath();
        ctx.moveTo(px + 6, py + T / 2 + off);
        ctx.quadraticCurveTo(px + T / 2, py + T / 2 - 6 + off, px + T - 6, py + T / 2 + off);
        ctx.stroke();
      }
      if (t === 'road') {
        ctx.fillStyle = '#F1F1F1';
        const vertical = x === 11;
        if (vertical) ctx.fillRect(px + T / 2 - 1.5, py + 8, 3, T - 16);
        else ctx.fillRect(px + 8, py + T / 2 - 1.5, T - 16, 3);
      }
      if (t === 'bridge') {
        ctx.fillStyle = '#7F5539';
        ctx.fillRect(px, py, 4, T);
        ctx.fillRect(px + T - 4, py, 4, T);
      }
    }
  }
  // 2) 배치 가능 영역 하이라이트
  if (o.allowed) {
    const pulse = o.reducedMotion ? 0.35 : 0.25 + 0.15 * Math.sin(o.time / 300);
    for (const key of o.allowed) {
      const [x, y] = key.split(',').map(Number);
      ctx.fillStyle = `rgba(255, 214, 10, ${pulse})`;
      ctx.fillRect(x * T + 2, y * T + 2, T - 4, T - 4);
      ctx.strokeStyle = 'rgba(200, 140, 0, 0.8)';
      ctx.lineWidth = 2;
      ctx.strokeRect(x * T + 2, y * T + 2, T - 4, T - 4);
    }
  }
  if (o.hover) {
    const ok = !o.allowed || o.allowed.has(`${o.hover.x},${o.hover.y}`);
    ctx.strokeStyle = ok ? '#FFFFFF' : 'rgba(230,57,70,0.9)';
    ctx.lineWidth = 3;
    ctx.strokeRect(o.hover.x * T + 1.5, o.hover.y * T + 1.5, T - 3, T - 3);
  }
  // 3) 건물 (뒤쪽 줄부터 그려서 앞 건물이 위에 오도록)
  const sorted = [...city.buildings].sort((a, b) => a.y - b.y || a.x - b.x);
  for (const bd of sorted) {
    drawBuilding(ctx, bd, o);
  }
}

function box(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  h: number,
  wall: string,
  roof: string,
  inset = 5,
) {
  const w = T - inset * 2;
  const d = T - 14;
  const top = py + 8 - h;
  // 그림자
  ctx.fillStyle = 'rgba(0,0,0,0.15)';
  ctx.fillRect(px + inset + 3, py + T - 6, w, 4);
  // 앞면(외벽)
  ctx.fillStyle = wall;
  ctx.fillRect(px + inset, top + d, w, h);
  // 지붕
  ctx.fillStyle = roof;
  ctx.fillRect(px + inset, top, w, d);
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 1;
  ctx.strokeRect(px + inset + 0.5, top + 0.5, w - 1, d + h - 1);
  return { fx: px + inset, fy: top + d, fw: w, fh: h, top };
}

function drawTextureOn(
  ctx: CanvasRenderingContext2D,
  src: string | undefined,
  x: number,
  y: number,
  w: number,
  h: number,
): boolean {
  const img = getTexture(src);
  if (!img) return false;
  const prev = ctx.imageSmoothingEnabled;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, x, y, w, h);
  ctx.imageSmoothingEnabled = prev;
  return true;
}

function drawBuilding(ctx: CanvasRenderingContext2D, bd: Building, o: DrawOptions) {
  const px = bd.x * T;
  const py = bd.y * T;
  const eco = BASE_BUILDINGS[bd.type];
  if (eco) {
    drawBase(ctx, bd, px, py);
  } else if (HEART_LOOKS[bd.type]) {
    drawHeart(ctx, bd, px, py, o);
  }
  if (o.highlightId === bd.id) {
    const a = o.reducedMotion ? 0.9 : 0.5 + 0.4 * Math.sin(o.time / 200);
    ctx.strokeStyle = `rgba(255,120,80,${a})`;
    ctx.lineWidth = 4;
    ctx.strokeRect(px - 2, py - 22, T + 4, T + 24);
  }
}

function drawBase(ctx: CanvasRenderingContext2D, bd: Building, px: number, py: number) {
  const def = BASE_BUILDINGS[bd.type];
  if (bd.type === 'dark-alley') {
    ctx.fillStyle = 'rgba(30,30,50,0.55)';
    ctx.fillRect(px, py, T, T);
    ctx.font = '18px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🌑', px + T / 2, py + T / 2 + 6);
    return;
  }
  if (bd.type === 'stairs-park') {
    ctx.fillStyle = def.color;
    ctx.fillRect(px + 1, py + 1, T - 2, T - 2);
    ctx.fillStyle = '#9A9A9A';
    for (let i = 0; i < 4; i++) ctx.fillRect(px + 6, py + T - 10 - i * 5, T - 12, 3);
    ctx.font = '20px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🌳', px + T / 2, py + 22);
    return;
  }
  if (bd.type === 'park') {
    ctx.fillStyle = def.color;
    ctx.fillRect(px + 2, py + 2, T - 4, T - 4);
    ctx.font = '24px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🌳', px + T / 2, py + T / 2 + 8);
    return;
  }
  const h = Math.round(def.height * T * 0.6) + 8;
  const f = box(ctx, px, py, h, def.color, def.roof);
  // 창문
  ctx.fillStyle = 'rgba(80,110,150,0.55)';
  const rows = Math.max(1, Math.floor(f.fh / 12));
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < 3; c++) {
      ctx.fillRect(f.fx + 5 + c * 11, f.fy + 4 + r * 12, 6, 6);
    }
  }
  ctx.font = '16px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(def.emoji, px + T / 2, f.top + 22);
}

function drawHeart(ctx: CanvasRenderingContext2D, bd: Building, px: number, py: number, o: DrawOptions) {
  drawHeartBody(ctx, bd, px, py, o);
  if (bd.art?.texture && !TEXTURE_SURFACES.has(bd.type)) drawBillboard(ctx, bd.art.texture, px, py, bd.art.target);
}

function drawHeartBody(ctx: CanvasRenderingContext2D, bd: Building, px: number, py: number, o: DrawOptions) {
  const look = HEART_LOOKS[bd.type];
  const tint = bd.art?.tint && bd.art.tint.length > 0 ? bd.art.tint : [look.base, look.accent, look.base];
  const tex = bd.art?.texture;
  switch (bd.type) {
    case 'mural': {
      // 가로로 긴 벽: 타일 폭 전체
      const h = 30;
      const top = py + T - 6 - h;
      ctx.fillStyle = 'rgba(0,0,0,0.15)';
      ctx.fillRect(px + 2, py + T - 6, T, 4);
      ctx.fillStyle = '#CFC6B8';
      ctx.fillRect(px - 2, top - 6, T + 4, 6);
      ctx.fillStyle = tint[0];
      ctx.fillRect(px - 2, top, T + 4, h);
      if (!drawTextureOn(ctx, tex, px - 2, top, T + 4, h)) {
        tint.forEach((c, i) => {
          ctx.fillStyle = c;
          ctx.fillRect(px + 2 + i * 14, top + 6, 10, h - 12);
        });
      }
      ctx.strokeStyle = 'rgba(0,0,0,0.3)';
      ctx.strokeRect(px - 1.5, top - 5.5, T + 3, h + 5);
      break;
    }
    case 'shelter': {
      const f = box(ctx, px, py, 26, tint[1] ?? look.base, tint[0] ?? look.accent, 4);
      if (!drawTextureOn(ctx, tex, f.fx, f.fy, f.fw, f.fh)) {
        ctx.fillStyle = tint[2] ?? '#FFFFFF';
        ctx.fillRect(f.fx + 4, f.fy + 6, 8, 8);
        ctx.fillRect(f.fx + f.fw - 12, f.fy + 6, 8, 8);
      }
      // 지붕 삼각
      ctx.fillStyle = tint[0] ?? look.accent;
      ctx.beginPath();
      ctx.moveTo(f.fx - 3, f.top + 4);
      ctx.lineTo(f.fx + f.fw / 2, f.top - 10);
      ctx.lineTo(f.fx + f.fw + 3, f.top + 4);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#6B4F3A';
      ctx.fillRect(f.fx + f.fw / 2 - 4, f.fy + f.fh - 12, 8, 12);
      break;
    }
    case 'green': {
      const spots = [
        [12, 30],
        [30, 26],
        [22, 14],
      ];
      spots.forEach(([dx, dy], i) => {
        ctx.fillStyle = '#7F5539';
        ctx.fillRect(px + dx - 2, py + dy, 4, 12);
        ctx.fillStyle = tint[i % tint.length];
        ctx.beginPath();
        ctx.arc(px + dx, py + dy - 2, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(0,0,0,0.2)';
        ctx.stroke();
      });
      break;
    }
    case 'light': {
      const variant = bd.art?.variant ?? 'soft';
      const radius = variant === 'bright' ? 46 : variant === 'angled' ? 24 : 20;
      const flick = o.reducedMotion ? 1 : 0.9 + 0.1 * Math.sin(o.time / 400);
      const g = ctx.createRadialGradient(px + T / 2, py + T / 2, 2, px + T / 2, py + T / 2, radius);
      g.addColorStop(0, hexA(tint[0], 0.75 * flick));
      g.addColorStop(1, hexA(tint[0], 0));
      ctx.fillStyle = g;
      ctx.fillRect(px + T / 2 - radius, py + T / 2 - radius, radius * 2, radius * 2);
      ctx.fillStyle = '#4A4E69';
      ctx.fillRect(px + T / 2 - 2, py + 10, 4, T - 16);
      ctx.fillStyle = tint[1] ?? look.accent;
      const lampY = variant === 'bright' ? py + 6 : py + 12;
      ctx.fillRect(px + T / 2 - 7, lampY, 14, 6);
      break;
    }
    case 'ramp': {
      ctx.fillStyle = tint[0];
      ctx.beginPath();
      ctx.moveTo(px + 4, py + T - 6);
      ctx.lineTo(px + T - 4, py + T - 6);
      ctx.lineTo(px + T - 4, py + 14);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = tint[1] ?? look.accent;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(px + 6, py + T - 10);
      ctx.lineTo(px + T - 6, py + 16);
      ctx.stroke();
      ctx.font = '14px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('♿', px + T - 14, py + T - 12);
      break;
    }
    case 'play': {
      ctx.fillStyle = tint[0];
      ctx.fillRect(px + 4, py + 6, T - 8, T - 12);
      ctx.strokeStyle = tint[1] ?? look.accent;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(px + 10, py + 14);
      ctx.lineTo(px + 26, py + T - 10);
      ctx.stroke();
      ctx.strokeStyle = tint[2] ?? '#457B9D';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(px + 30, py + 12);
      ctx.lineTo(px + 42, py + 12);
      ctx.moveTo(px + 32, py + 12);
      ctx.lineTo(px + 32, py + T - 10);
      ctx.moveTo(px + 40, py + 12);
      ctx.lineTo(px + 40, py + T - 10);
      ctx.stroke();
      break;
    }
    case 'board': {
      ctx.fillStyle = '#6B4F3A';
      ctx.fillRect(px + T / 2 - 2, py + 22, 4, T - 26);
      const sx = px + 4;
      const sy = py + 4;
      const sw = T - 8;
      const sh = 22;
      ctx.fillStyle = tint[0];
      ctx.fillRect(sx, sy, sw, sh);
      if (!drawTextureOn(ctx, tex, sx, sy, sw, sh)) {
        ctx.fillStyle = tint[1] ?? look.accent;
        ctx.fillRect(sx + 4, sy + 8, sw - 8, 3);
        ctx.fillRect(sx + 4, sy + 13, sw - 14, 3);
      }
      ctx.strokeStyle = '#3D2C1E';
      ctx.lineWidth = 2;
      ctx.strokeRect(sx, sy, sw, sh);
      break;
    }
  }
}

/** 외벽에 텍스처를 입힐 수 없는 건물(숲·놀이·조명·경사로)은 작품을 빌보드(평면 패널)로 띄운다 */
const TEXTURE_SURFACES = new Set(['mural', 'shelter', 'board']);
function drawBillboard(ctx: CanvasRenderingContext2D, src: string, px: number, py: number, target?: string) {
  const img = getTexture(src);
  if (!img) return;
  const w = target === 'wall' ? 26 : 38;
  const h = target === 'wall' ? 26 : 19;
  const x = px + (T - w) / 2;
  const y = py - h + 4;
  ctx.fillStyle = '#6B4F3A';
  ctx.fillRect(px + T / 2 - 1.5, y + h, 3, 10);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(x - 3, y - 3, w + 6, h + 6);
  drawTextureOn(ctx, src, x, y, w, h);
  ctx.strokeStyle = '#3D2C1E';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x - 3, y - 3, w + 6, h + 6);
}

function hexA(hex: string, a: number): string {
  const h = hex.replace('#', '');
  if (h.length !== 6) return `rgba(255,230,150,${a})`;
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${a})`;
}
