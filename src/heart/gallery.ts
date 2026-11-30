import { residentTitle } from './residents';
import { getStory } from './stories';
import { findResponse } from './storyEngine';
import type { HeartSave, RoundLog } from './types';

export interface Artwork {
  round: RoundLog;
  index: number;
  residentTitle: string;
  responseLabel: string;
}

export function artworks(save: HeartSave): Artwork[] {
  return save.rounds.map((r, index) => {
    const story = getStory(r.storyId);
    const resp = story ? findResponse(story, r.responseId) : undefined;
    return {
      round: r,
      index,
      residentTitle: story?.final ? '나의 마음 공간' : residentTitle(story?.resident.id ?? ''),
      responseLabel: resp?.label ?? '',
    };
  });
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (!src) return resolve(null);
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const out: string[] = [];
  let line = '';
  for (const ch of text) {
    if (ctx.measureText(line + ch).width > maxW && line) {
      out.push(line);
      line = ch;
    } else line += ch;
  }
  if (line) out.push(line);
  return out;
}

/** 작품들을 한 장의 PNG(A4 가로 비율 1754×1240)로 합친다 */
export async function buildGalleryPng(save: HeartSave): Promise<string> {
  const W = 1754;
  const H = 1240;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#FFF9F2';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#3D2C4E';
  ctx.font = 'bold 56px "Noto Sans KR", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`💗 마음 도시 갤러리 · ${save.playerCode}`, 70, 110);
  ctx.font = '28px "Noto Sans KR", sans-serif';
  ctx.fillStyle = '#6D597A';
  ctx.fillText(`들어 준 이야기 ${save.completed.length}개 · 만든 마음 공간 ${save.rounds.length}곳`, 72, 160);

  const works = artworks(save);
  const cols = 4;
  const rowsN = Math.max(1, Math.ceil(works.length / cols));
  const gap = 30;
  const cellW = (W - 140 - gap * (cols - 1)) / cols;
  const cellH = Math.min(500, (H - 220 - gap * (rowsN - 1)) / rowsN);
  for (let i = 0; i < works.length; i++) {
    const w = works[i];
    const x = 70 + (i % cols) * (cellW + gap);
    const y = 200 + Math.floor(i / cols) * (cellH + gap);
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#E5D9F2';
    ctx.lineWidth = 3;
    ctx.fillRect(x, y, cellW, cellH);
    ctx.strokeRect(x, y, cellW, cellH);
    const artH = cellH * 0.55;
    const img = await loadImage(w.round.design.dataUrl);
    if (img) {
      const scale = Math.min((cellW - 30) / img.width, (artH - 20) / img.height);
      const iw = img.width * scale;
      const ih = img.height * scale;
      ctx.imageSmoothingEnabled = typeof w.round.design.pattern === 'string' && w.round.design.pattern.startsWith('studio:');
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, x + (cellW - iw) / 2, y + 15 + (artH - 20 - ih) / 2, iw, ih);
    } else {
      const pal = w.round.design.palette.length ? w.round.design.palette : ['#DDDDDD'];
      const sw = (cellW - 30) / pal.length;
      pal.forEach((col, k) => {
        ctx.fillStyle = col;
        ctx.fillRect(x + 15 + k * sw, y + 15, sw, artH - 20);
      });
    }
    ctx.fillStyle = '#3D2C4E';
    ctx.font = 'bold 24px "Noto Sans KR", sans-serif';
    ctx.fillText(w.residentTitle, x + 15, y + artH + 30);
    ctx.font = '20px "Noto Sans KR", sans-serif';
    ctx.fillStyle = '#555555';
    ctx.fillText(w.responseLabel, x + 15, y + artH + 60);
    if (w.round.design.reason) {
      ctx.fillStyle = '#6D597A';
      wrapText(ctx, `🎨 ${w.round.design.reason}`, cellW - 30)
        .slice(0, 2)
        .forEach((ln, k) => ctx.fillText(ln, x + 15, y + artH + 92 + k * 26));
    }
  }
  return c.toDataURL('image/png');
}

export async function downloadGalleryPng(save: HeartSave) {
  const url = await buildGalleryPng(save);
  const a = document.createElement('a');
  a.href = url;
  a.download = `마음도시_갤러리_${save.playerCode}.png`;
  document.body.appendChild(a);
  a.click();
  a.remove();
}
