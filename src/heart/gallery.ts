import { exportCanvasPng } from '../game/exportFile';
import { getChapter } from './chapters';
import { residentTitle } from './residents';
import { getStory } from './stories';
import { findResponse } from './storyEngine';
import { PROJECT_BY_ID } from './projects';
import { loadAllCities } from './save';
import { playLabel } from './play';
import { BLUEPRINT_ART } from './blueprintArt';
import type { BuildType, HeartSave, RoundDesign } from './types';

export interface Artwork {
  design: RoundDesign;
  key: string;
  residentTitle: string;
  responseLabel: string;
  /** 그림 없이 둔 작품은 시설 그림으로 보여 준다 */
  buildType?: BuildType;
}

/** 작품 목록. chapter를 주면 그 챕터의 작품만 */
export function artworks(save: HeartSave, chapter?: string): Artwork[] {
  const storyWorks = save.rounds.flatMap((r, index) => {
    const story = getStory(r.storyId);
    if (chapter && story?.chapter !== chapter) return [];
    const resp = story ? findResponse(story, r.responseId) : undefined;
    return [{
      design: r.design,
      buildType: resp?.buildType,
      key: `story-${index}`,
      residentTitle: story?.final ? '나의 마음 공간' : residentTitle(story?.resident.id ?? ''),
      responseLabel: story && resp ? (r.play ? playLabel(story, resp) : resp.label.replace(/^[^가-힣A-Za-z0-9"']+\s*/u, '')) : '',
    }];
  });
  const projectWorks = Object.entries(loadAllCities(save.playerCode)).flatMap(([id, city]) => {
    if (chapter && id !== chapter) return [];
    return city.buildings.flatMap((building) => {
      const { project, art } = building;
      if (!project || (!art?.texture && !art?.tint?.length)) return [];
      const title = PROJECT_BY_ID.get(project.id)?.title ?? '자유 설계';
      return [{
        key: `project-${building.id}`,
        design: {
          dataUrl: art.texture ?? '',
          palette: art.tint ?? [],
          pattern: 'studio:project',
          reason: art.caption,
        },
        residentTitle: `${getChapter(id).title} · ${title}`,
        responseLabel: building.label ?? '',
      }];
    });
  });
  return [...storyWorks, ...projectWorks];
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

const GALLERY_FONT = '"Pretendard", "Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans KR", system-ui, sans-serif';

async function renderGalleryCanvas(save: HeartSave, chapter?: string, works = artworks(save, chapter)): Promise<HTMLCanvasElement> {
  const W = 1754;
  const H = 1240;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#FFF9F2';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#304a3c';
  ctx.font = `bold 56px ${GALLERY_FONT}`;
  ctx.textAlign = 'left';
  const ch = chapter ? getChapter(chapter) : null;
  ctx.fillText(`마음 도시 갤러리 · ${save.playerCode}`, 70, 110);
  ctx.font = `28px ${GALLERY_FONT}`;
  ctx.fillStyle = '#6D597A';
  ctx.fillText(`${ch ? `챕터 ${ch.no} · ${ch.title} · ` : ''}만든 마음 공간 ${works.length}곳`, 72, 160);

  const cols = works.length > 12 ? 6 : 4;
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
    const blank = !w.design.dataUrl && !w.design.palette.length;
    const img = await loadImage(w.design.dataUrl || (blank && w.buildType ? BLUEPRINT_ART[w.buildType] : ''));
    if (img) {
      const scale = Math.min((cellW - 30) / img.width, (artH - 20) / img.height);
      const iw = img.width * scale;
      const ih = img.height * scale;
      ctx.imageSmoothingEnabled = blank || (typeof w.design.pattern === 'string' && w.design.pattern.startsWith('studio:'));
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, x + (cellW - iw) / 2, y + 15 + (artH - 20 - ih) / 2, iw, ih);
    } else {
      const pal = w.design.palette.length ? w.design.palette : ['#DDDDDD'];
      const sw = (cellW - 30) / pal.length;
      pal.forEach((col, k) => {
        ctx.fillStyle = col;
        ctx.fillRect(x + 15 + k * sw, y + 15, sw, artH - 20);
      });
    }
    ctx.fillStyle = '#304a3c';
    ctx.font = `bold ${cols > 4 ? 19 : 24}px ${GALLERY_FONT}`;
    ctx.fillText(wrapText(ctx, w.residentTitle, cellW - 30)[0] ?? '', x + 15, y + artH + 30);
    ctx.font = `${cols > 4 ? 16 : 20}px ${GALLERY_FONT}`;
    ctx.fillStyle = '#555555';
    ctx.fillText(wrapText(ctx, w.responseLabel, cellW - 30)[0] ?? '', x + 15, y + artH + 60);
    if (w.design.reason && cellH > 260) {
      ctx.fillStyle = '#6D597A';
      wrapText(ctx, `🎨 ${w.design.reason}`, cellW - 30)
        .slice(0, 2)
        .forEach((ln, k) => ctx.fillText(ln, x + 15, y + artH + 92 + k * 26));
    }
  }
  return c;
}

/** 작품들을 한 장의 PNG(A4 가로 비율 1754×1240)로 합친다 */
export async function buildGalleryPng(save: HeartSave, chapter?: string, works = artworks(save, chapter)): Promise<string> {
  const c = await renderGalleryCanvas(save, chapter, works);
  return c.toDataURL('image/png');
}

export async function downloadGalleryPng(save: HeartSave, chapter?: string, works?: Artwork[], page?: number) {
  const canvas = await renderGalleryCanvas(save, chapter, works);
  const region = chapter ? `_챕터${getChapter(chapter).no}` : '';
  exportCanvasPng(canvas, `마음도시_갤러리_${save.playerCode}${region}${page ? `_${page}쪽` : ''}.png`);
}
