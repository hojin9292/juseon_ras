export type ArtSurface = 'wall' | 'mural' | 'sign' | 'none';
export type Motif = 'contours' | 'print' | 'tiles';
export type Tool = 'pen' | 'marker' | 'eraser' | 'line' | 'ellipse' | 'text' | 'stamp';
export type Point = { x: number; y: number };
export type Colors = [string, string, string];

export interface Composition {
  motif: Motif;
  seed: number;
  density: number;
}
export interface Mark {
  tool: Tool;
  points: Point[];
  color: string;
  width: number;
  text?: string;
}
export interface Artwork {
  colors: Colors;
  composition: Composition | null;
  marks: Mark[];
}
export interface StudioDraft extends Artwork {
  caption: string;
}

export const MOTIFS: Record<Motif, string> = { contours: '강의 등고선', print: '도시 판화', tiles: '기하 타일' };
export const SURFACE_NAMES: Record<ArtSurface, string> = { wall: '외벽', mural: '벽화', sign: '안내판', none: '재료와 보조 그래픽' };
export const PALETTES: { name: string; colors: Colors }[] = [
  { name: '강변', colors: ['#f4ead4', '#71998c', '#233f45'] },
  { name: '벽돌', colors: ['#f3e6d7', '#bc7459', '#514244'] },
  { name: '밤의 도시', colors: ['#273649', '#7593ad', '#f5d6a3'] },
  { name: '회화', colors: ['#f1e6d2', '#a485a2', '#493a54'] },
];

function seededRandom(seed: number) {
  let value = seed >>> 0;
  return () => {
    value = (Math.imul(1664525, value) + 1013904223) >>> 0;
    return value / 4294967296;
  };
}

export function normalizeSeed(value: number): number {
  return Number.isFinite(value) ? Math.min(999999, Math.max(1, Math.trunc(value))) : 1;
}

function contours(ctx: CanvasRenderingContext2D, c: Colors, rand: () => number, density: number) {
  const phase = rand() * 7;
  const waves = 7 + density * 3;
  for (let i = -3; i < waves + 3; i++) {
    const y = i / waves + rand() * .037;
    const amplitude = .10 + rand() * .17;
    ctx.beginPath();
    for (let x = -.05; x < 1.07; x += .016) {
      const offset = Math.sin(x * 6.2 + phase + i * .089) * amplitude
        + Math.sin(x * 11.5 + phase) * .037 + (x - .5) * .18;
      if (x === -.05) ctx.moveTo(x, y + offset);
      else ctx.lineTo(x, y + offset);
    }
    ctx.strokeStyle = i % 4 === 0 ? c[2] : c[1];
    ctx.lineWidth = i % 4 === 0 ? .012 : .0035 + rand() * .009;
    ctx.globalAlpha = i % 4 === 0 ? .88 : .64;
    ctx.stroke();
  }
}

function print(ctx: CanvasRenderingContext2D, c: Colors, rand: () => number, density: number) {
  const shift = .10 + rand() * .24;
  ctx.fillStyle = c[1];
  ctx.fillRect(0, shift, 1, .37);
  ctx.fillStyle = c[2];
  const blocks = 4 + density * 2;
  for (let i = 0; i < blocks; i++) {
    const x = i / blocks;
    const height = .13 + rand() * .40;
    const roof = .83 - height;
    ctx.fillRect(x, roof, .48 / blocks + rand() * .041, height);
    ctx.fillStyle = c[0];
    for (let row = roof + .06; row < .78; row += .075) {
      if (rand() > .24) ctx.fillRect(x + .018, row, .019, .027);
    }
    ctx.fillStyle = c[2];
  }
  ctx.fillStyle = c[1];
  ctx.fillRect(0, .86, 1, .14);
  ctx.fillStyle = c[2];
  ctx.beginPath();
  ctx.ellipse(.69 + rand() * .20, .18, .05, .083, 0, 0, Math.PI * 2);
  ctx.fill();
}

function tiles(ctx: CanvasRenderingContext2D, c: Colors, rand: () => number, density: number) {
  const cols = 4 + density;
  const rows = Math.max(3, Math.round(cols * .67));
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const w = 1 / cols;
    const h = 1 / rows;
    const reverse = rand() > .5;
    ctx.save();
    ctx.translate(x * w, y * h);
    ctx.fillStyle = c[(x + y) % 2 ? 2 : 1];
    ctx.beginPath();
    ctx.moveTo(w * .51, h * .06);
    ctx.lineTo(w * .94, h * .48);
    ctx.lineTo(w * .49, h * .94);
    ctx.lineTo(w * .06, h * .52);
    ctx.fill();
    ctx.fillStyle = c[0];
    ctx.beginPath();
    ctx.moveTo(w * .50, h * .16);
    ctx.lineTo(w * (reverse ? .82 : .18), h * .50);
    ctx.lineTo(w * .50, h * .83);
    ctx.fill();
    ctx.restore();
  }
}

const patterns = { contours, print, tiles };

export function renderBase(canvas: HTMLCanvasElement, colors: Colors, composition: Composition | null) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.save();
  ctx.scale(canvas.width, canvas.height);
  ctx.fillStyle = colors[0];
  ctx.fillRect(0, 0, 1, 1);
  if (composition) {
    const rand = seededRandom(composition.seed);
    patterns[composition.motif](ctx, colors, rand, composition.density);
    ctx.globalAlpha = .10;
    ctx.fillStyle = colors[2];
    for (let i = 0; i < 1900; i++) ctx.fillRect(rand(), rand(), .001 + rand() * .002, .002);
  }
  ctx.restore();
}

function drawMark(ctx: CanvasRenderingContext2D, mark: Mark, w: number, h: number) {
  const first = mark.points[0];
  if (!first) return;
  const end = mark.points[mark.points.length - 1];
  const x = first.x * w, y = first.y * h;
  const dx = (end.x - first.x) * w, dy = (end.y - first.y) * h;
  ctx.save();
  ctx.globalCompositeOperation = mark.tool === 'eraser' ? 'destination-out' : 'source-over';
  ctx.globalAlpha = mark.tool === 'marker' ? .33 : 1;
  ctx.strokeStyle = ctx.fillStyle = mark.color;
  ctx.lineWidth = mark.width * (mark.tool === 'marker' ? 2.3 : 1);
  ctx.lineCap = ctx.lineJoin = 'round';

  if (mark.tool === 'stamp') {
    ctx.font = `700 ${mark.width}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(mark.text ?? '', x, y);
  } else if (mark.tool === 'text') {
    ctx.font = `700 ${Math.max(20, mark.width * 2.1)}px sans-serif`;
    ctx.textBaseline = 'top';
    ctx.fillText(mark.text ?? '', x, y, Math.max(1, w - x));
  } else if (mark.tool === 'ellipse') {
    ctx.beginPath();
    ctx.ellipse(x + dx / 2, y + dy / 2, Math.max(.5, Math.abs(dx) / 2), Math.max(.5, Math.abs(dy) / 2), 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (mark.points.length === 1) {
    ctx.beginPath();
    ctx.arc(x, y, ctx.lineWidth / 2, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(x, y);
    if (mark.tool !== 'line') {
      for (let i = 1; i < mark.points.length - 1; i++) {
        const a = mark.points[i], b = mark.points[i + 1];
        ctx.quadraticCurveTo(a.x*w, a.y*h, (a.x+b.x)*w/2, (a.y+b.y)*h/2);
      }
    }
    ctx.lineTo(end.x * w, end.y * h);
    ctx.stroke();
  }
  ctx.restore();
}

export function renderInk(canvas: HTMLCanvasElement, marks: Mark[], pending?: Mark) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  for (const mark of marks) drawMark(ctx, mark, canvas.width, canvas.height);
  if (pending) drawMark(ctx, pending, canvas.width, canvas.height);
}

function luminance(color: string) {
  const linear = [1, 3, 5].map((offset) => {
    const n = parseInt(color.slice(offset, offset + 2), 16) / 255;
    return n <= .04045 ? n / 12.92 : ((n + .055) / 1.055) ** 2.4;
  });
  return linear[0] * .2126 + linear[1] * .7152 + linear[2] * .0722;
}

export function contrastRatio(a: string, b: string) {
  const values = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (values[0] + .05) / (values[1] + .05);
}
