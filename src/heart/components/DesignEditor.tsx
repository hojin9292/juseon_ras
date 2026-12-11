import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { canvasToCompactDataUrl, exportCanvasPng } from '../../game/exportFile';
import {
  contrastRatio, MOTIFS, normalizeSeed, PALETTES, renderBase, renderInk, SURFACE_NAMES,
  type Artwork, type ArtSurface, type Colors, type Composition, type Mark, type Motif, type Point, type StudioDraft, type Tool,
} from '../artStudio';
import type { RoundDesign } from '../types';
import { GameIcon, type IconName } from '../../ui/GameIcon';
import './studio.css';

const TOOLS: [Tool, string, IconName?][] = [
  ['pen', '펜'], ['marker', '마커'], ['eraser', '지우개'], ['line', '직선'], ['ellipse', '타원'], ['text', '문자'],
];
const ROLES = ['바탕색', '보조색', '강조색'];
const DEFAULT_COMPOSITION: Composition = { motif: 'contours', seed: 251, density: 3 };
const START: Artwork = { colors: PALETTES[0].colors, composition: null, marks: [] };
const PLAY_START: Artwork = { ...START, colors: ['#ffffff', START.colors[1], START.colors[2]] };

interface History {
  past: Artwork[];
  current: Artwork;
  future: Artwork[];
}
const HISTORY_LIMIT = 24;
const PLAY_TOOLS: [Tool, string, IconName][] = [['pen', '크레용', 'crayon'], ['marker', '물감', 'paintbrush'], ['eraser', '지우개', 'eraser']];
const STAMPS = [['별', '★', 'star'], ['하트', '♥', 'heart'], ['꽃', '✿', 'daisy'], ['잎', '❧', 'sprig']] as const;
const CRAYONS = [['빨강', '#bc324d'], ['주황', '#b2511d'], ['노랑', '#f7bb32'], ['초록', '#267657'], ['파랑', '#2457a6'], ['보라', '#79469a'], ['하양', '#fffdf4']] as const;
const PLAY_BACKGROUNDS: { name: string; colors: Colors; composition: Composition }[] = [
  { name: '초록 물결', colors: PALETTES[0].colors, composition: { motif: 'contours', seed: 47, density: 2 } },
  { name: '노을 마을', colors: PALETTES[1].colors, composition: { motif: 'print', seed: 109, density: 3 } },
  { name: '별빛 타일', colors: PALETTES[2].colors, composition: { motif: 'tiles', seed: 21, density: 2 } },
];

const withinCanvas = (n: number) => Math.min(1, Math.max(0, n));

function selectFromTouch(event: PointerEvent<HTMLButtonElement>, select: () => void) {
  if (event.pointerType !== 'touch' || !event.isPrimary) return;
  const bounds = event.currentTarget.getBoundingClientRect();
  if (event.clientX >= bounds.left && event.clientX < bounds.right && event.clientY >= bounds.top && event.clientY < bounds.bottom) select();
}

export function DesignEditor({
  target, initial, brief, play = false, onChange, onDone,
}: {
  target: ArtSurface;
  initial?: StudioDraft;
  brief?: string;
  play?: boolean;
  onChange: (draft: StudioDraft) => void;
  onDone: (design: RoundDesign) => void;
}) {
  const [state, setState] = useState<History>(() => ({ past: [], current: initial ?? (play ? PLAY_START : START), future: [] }));
  const artwork = state.current;
  const [settings, setSettings] = useState<Composition>(initial?.composition ?? DEFAULT_COMPOSITION);
  const [caption, setCaption] = useState(initial?.caption ?? '');
  const [tool, setTool] = useState<Tool>('pen');
  const [slot, setSlot] = useState(2);
  const [size, setSize] = useState(8);
  const [text, setText] = useState('');
  const [stamp, setStamp] = useState<string>(STAMPS[0][1]);
  const [crayon, setCrayon] = useState(4);
  const [keyboardPoint, setKeyboardPoint] = useState<Point | null>(null);
  const base = useRef<HTMLCanvasElement>(null);
  const ink = useRef<HTMLCanvasElement>(null);
  const active = useRef<{ pointer: number; mark: Mark }>();
  const frame = useRef(0);
  const width = play ? 512 : 640;
  const height = target === 'wall' ? Math.round(width * .625) : width / 2;
  const hasArt = artwork.composition !== null || artwork.marks.some(({ tool }) => tool !== 'eraser');
  const whitePaper = artwork.composition === null && artwork.colors[0] === PLAY_START.colors[0];

  useEffect(() => onChange({ ...artwork, caption }), [artwork, caption, onChange]);
  useEffect(() => {
    if (base.current) renderBase(base.current, artwork.colors, artwork.composition);
  }, [artwork.colors, artwork.composition]);
  useEffect(() => {
    if (ink.current) renderInk(ink.current, artwork.marks);
  }, [artwork.marks]);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  function commit(next: Artwork) {
    setState((current) => ({
      past: [...current.past.slice(1 - HISTORY_LIMIT), current.current],
      current: next, future: [],
    }));
  }

  function undo() {
    setState((current) => {
      const previous = current.past[current.past.length - 1];
      if (!previous) return current;
      return { past: current.past.slice(0, -1), current: previous, future: [current.current, ...current.future] };
    });
  }

  function redo() {
    setState((current) => {
      const next = current.future[0];
      if (!next) return current;
      return { past: [...current.past, current.current], current: next, future: current.future.slice(1) };
    });
  }

  function refreshDrawing() {
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      if (ink.current) renderInk(ink.current, artwork.marks, active.current?.mark);
    });
  }

  function pointFromClient(canvas: HTMLCanvasElement, clientX: number, clientY: number): Point {
    const bounds = canvas.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return { x: 0.5, y: 0.5 };
    return { x: withinCanvas((clientX - bounds.left) / bounds.width), y: withinCanvas((clientY - bounds.top) / bounds.height) };
  }

  function pointAt(event: PointerEvent<HTMLCanvasElement>): Point {
    return pointFromClient(event.currentTarget, event.clientX, event.clientY);
  }

  function createMark(point: Point, pressure = 0.5): Mark {
    const pressureScale = pressure > 0 ? 0.72 + Math.min(1, pressure) * 0.56 : 1;
    if (play) {
      const baseWidth = tool === 'stamp' ? size * 6 : size * 1.6;
      return {
        tool,
        points: [point],
        color: CRAYONS[crayon][1],
        width: tool === 'stamp' ? baseWidth : baseWidth * pressureScale,
        text: stamp,
      };
    }
    return {
      tool,
      points: [point],
      color: artwork.colors[slot],
      width: tool === 'text' ? size : size * pressureScale,
      text: text.trim(),
    };
  }

  function start(event: PointerEvent<HTMLCanvasElement>) {
    if (active.current || !event.isPrimary || (event.pointerType === 'mouse' && event.button !== 0) || (tool === 'text' && !text.trim())) return;
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      /* 일부 모바일 WebView에서는 pointer capture가 실패할 수 있다 */
    }
    const penPressure = event.pointerType === 'pen' ? event.pressure : 0.5;
    active.current = { pointer: event.pointerId, mark: createMark(pointAt(event), penPressure) };
    refreshDrawing();
  }

  function appendPoint(canvas: HTMLCanvasElement, clientX: number, clientY: number, draft: { pointer: number; mark: Mark }) {
    const points = draft.mark.points;
    const point = pointFromClient(canvas, clientX, clientY);
    if (draft.mark.tool === 'text' || draft.mark.tool === 'stamp') return false;
    if (draft.mark.tool === 'line' || draft.mark.tool === 'ellipse') {
      points[1] = point;
      return true;
    }
    const previous = points[points.length - 1];
    if (Math.hypot(point.x - previous.x, point.y - previous.y) < .002) return false;
    points.push(point);
    return true;
  }

  function move(event: PointerEvent<HTMLCanvasElement>) {
    const draft = active.current;
    if (!draft || draft.pointer !== event.pointerId) return;
    if (draft.mark.tool === 'text' || draft.mark.tool === 'stamp') return;
    const canvas = event.currentTarget;
    const coalesced = typeof event.nativeEvent.getCoalescedEvents === 'function'
      ? event.nativeEvent.getCoalescedEvents()
      : [];
    let changed = false;
    if (coalesced.length > 0 && draft.mark.tool !== 'line' && draft.mark.tool !== 'ellipse') {
      for (const sample of coalesced) {
        if (appendPoint(canvas, sample.clientX, sample.clientY, draft)) changed = true;
      }
    } else {
      changed = appendPoint(canvas, event.clientX, event.clientY, draft);
    }
    if (changed) refreshDrawing();
  }

  function finishStroke(event: PointerEvent<HTMLCanvasElement>, save: boolean) {
    if (active.current?.pointer !== event.pointerId) return;
    if (save) move(event);
    const { mark } = active.current;
    active.current = undefined;
    cancelAnimationFrame(frame.current);
    if (save) commit({ ...artwork, marks: [...artwork.marks, mark] });
    else refreshDrawing();
  }

  function keyDraw(event: KeyboardEvent<HTMLCanvasElement>) {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z') {
      event.preventDefault();
      if (event.shiftKey) redo();
      else undo();
      return;
    }
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'y') {
      event.preventDefault();
      redo();
      return;
    }
    if (event.key === '[') {
      event.preventDefault();
      setSize((s) => Math.max(2, s - 2));
      return;
    }
    if (event.key === ']') {
      event.preventDefault();
      setSize((s) => Math.min(28, s + 2));
      return;
    }
    const point = keyboardPoint ?? { x: .5, y: .5 };
    const offsets: Record<string, Point> = { ArrowLeft: { x: -.025, y: 0 }, ArrowRight: { x: .025, y: 0 }, ArrowUp: { x: 0, y: -.025 }, ArrowDown: { x: 0, y: .025 } };
    const delta = offsets[event.key];
    if (delta) {
      event.preventDefault();
      setKeyboardPoint({ x: withinCanvas(point.x + delta.x), y: withinCanvas(point.y + delta.y) });
    } else if ((event.key === ' ' || event.key === 'Enter') && (tool !== 'text' || text.trim())) {
      event.preventDefault();
      const mark = createMark(point);
      if (tool === 'line' || tool === 'ellipse') mark.points.push({ x: withinCanvas(point.x + .15), y: withinCanvas(point.y + .14) });
      commit({ ...artwork, marks: [...artwork.marks, mark] });
    }
  }

  function composite() {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d')!;
    if (base.current && ink.current) {
      ctx.drawImage(base.current, 0, 0);
      ctx.drawImage(ink.current, 0, 0);
    }
    return canvas;
  }

  function download() {
    exportCanvasPng(composite(), 'maeum-city-artwork.png');
  }

  function finish() {
    onDone({
      palette: artwork.colors,
      pattern: artwork.composition ? `studio:${artwork.composition.motif}:${artwork.composition.seed}:${artwork.composition.density}` : 'studio:manual',
      dataUrl: hasArt ? canvasToCompactDataUrl(composite(), .78) : '',
      reason: caption.trim() || undefined,
    });
  }

  function editColor(index: number, color: string) {
    const colors = [...artwork.colors] as Colors;
    colors[index] = color;
    commit({ ...artwork, colors });
  }

  function generate() {
    const seed = normalizeSeed(settings.seed);
    setSettings({ ...settings, seed });
    commit({ ...artwork, composition: { ...settings, seed } });
  }

  function selectStamp(symbol: string) {
    setStamp(symbol);
    setTool('stamp');
  }

  function selectCrayon(index: number) {
    setCrayon(index);
    if (tool === 'eraser') setTool('pen');
  }

  return (
    <div className={`studio step-design${play ? ' studio-play' : ''}`}>
      {!play && <header className="studio-header">
        <div><h3>{SURFACE_NAMES[target]}</h3><p>{brief}</p></div>
        <button type="button" className="studio-button" disabled={!hasArt} onClick={download}>PNG 저장</button>
      </header>}
      <div className="studio-layout">
        <div className="studio-workspace">
          <div className="studio-toolbar" role="group" aria-label="그리기 도구">
            {(play ? PLAY_TOOLS : TOOLS).map(([id, label, art]) => (
              <button key={id} type="button" className="studio-button" aria-pressed={tool === id} onClick={() => setTool(id)}
                onPointerUp={play ? (event) => selectFromTouch(event, () => setTool(id)) : undefined}>{art && <GameIcon name={art} size={22} />} {label}</button>
            ))}
            {play && STAMPS.map(([name, symbol, art]) => (
              <button key={name} type="button" className="studio-button stamp-tool" aria-label={`${name} 도장`}
                aria-pressed={tool === 'stamp' && stamp === symbol} onClick={() => selectStamp(symbol)}
                onPointerUp={(event) => selectFromTouch(event, () => selectStamp(symbol))}><GameIcon name={art} size={25} /></button>
            ))}
          </div>
          {play && <div className="studio-toolbar studio-swatches" role="group" aria-label="색 고르기">
            {CRAYONS.map(([name, color], index) => (
              <button key={name} type="button" className="studio-button" aria-label={name} aria-pressed={index === crayon}
                onClick={() => selectCrayon(index)} onPointerUp={(event) => selectFromTouch(event, () => selectCrayon(index))}>
                <span style={{ backgroundColor: color }} />
              </button>
            ))}
          </div>}
          <div className="studio-board">
            <div className="studio-paper" style={{ aspectRatio: `${width} / ${height}`, maxWidth: `min(100%, calc(44dvh * ${width / height}))` }}>
              <canvas ref={base} width={width} height={height} aria-hidden="true" />
              <canvas ref={ink} width={width} height={height} className="studio-ink" tabIndex={0} aria-label="작품 그리기"
                aria-describedby="studio-drawing-help"
                onPointerDown={start} onPointerMove={move} onPointerUp={(event) => finishStroke(event, true)}
                onPointerCancel={(event) => finishStroke(event, false)}
                onLostPointerCapture={(event) => finishStroke(event, false)}
                onFocus={(event) => { if (event.currentTarget.matches(':focus-visible')) setKeyboardPoint({ x: .5, y: .5 }); }}
                onBlur={() => setKeyboardPoint(null)} onKeyDown={keyDraw} />
              {keyboardPoint && <span className="studio-crosshair" aria-hidden="true"
                style={{ left: `${keyboardPoint.x * 100}%`, top: `${keyboardPoint.y * 100}%` }} />}
            </div>
          </div>
          <p id="studio-drawing-help" className="sr-only">방향키로 위치를 옮기고 Enter로 현재 도구를 적용합니다. Ctrl 또는 Command와 Z로 되돌립니다.</p>
          <div className="studio-toolbar studio-status">
            <label className="studio-size-label">
              굵기
              <span
                className={`studio-brush-dot${tool === 'eraser' ? ' is-eraser' : ''}`}
                aria-hidden="true"
                style={{
                  width: `${Math.max(6, Math.min(26, size))}px`,
                  height: `${Math.max(6, Math.min(26, size))}px`,
                  backgroundColor: tool === 'eraser' ? 'transparent' : (play ? CRAYONS[crayon][1] : artwork.colors[slot]),
                }}
              />
              <input type="range" min={2} max={28} value={size} onChange={(event) => setSize(Number(event.target.value))} />
              <output>{size}</output>
            </label>
            <button type="button" className="studio-button" disabled={!state.past.length} onClick={undo}>되돌리기</button>
            <button type="button" className="studio-button" disabled={!state.future.length} onClick={redo}>다시 실행</button>
            <button type="button" className="studio-button" disabled={!artwork.marks.length}
              onClick={() => commit({ ...artwork, marks: [] })}>{play ? '다 지우기' : '손그림 지우기'}</button>
          </div>
          {tool === 'text' && (
            <label className="studio-text">넣을 문구 <input maxLength={28} value={text}
              onChange={(event) => setText(event.target.value)} placeholder="입력하고 그림에서 삽입할 위치를 선택하세요." /></label>
          )}
        </div>
        {play ? <div className="studio-toolbar studio-play-backgrounds" role="group" aria-label="도화지 바탕">
          <button type="button" className="studio-button" aria-pressed={whitePaper}
            onClick={() => { if (!whitePaper) commit({ ...artwork, colors: PLAY_START.colors, composition: null }); }}>하얀 도화지</button>
          <details>
            <summary className="studio-button">다른 바탕 무늬</summary>
            <div className="studio-toolbar">
              {PLAY_BACKGROUNDS.map(({ name, colors, composition }) => {
                const selected = artwork.composition?.seed === composition.seed && artwork.composition?.motif === composition.motif;
                return <button type="button" key={name} className="studio-button" aria-pressed={selected}
                  onClick={() => { if (!selected) commit({ ...artwork, colors, composition }); }}>{name}</button>;
              })}
            </div>
          </details>
        </div> : <aside className="studio-settings" aria-label="작품 설정">
          <fieldset>
            <legend>색과 재료</legend>
            <label className="studio-setting">색 조합
              <select value={PALETTES.findIndex((set) => set.colors.every((color, i) => color === artwork.colors[i]))}
                onChange={(event) => { const next = PALETTES[Number(event.target.value)]; if (next) commit({ ...artwork, colors: next.colors }); }}>
                <option value="-1" disabled>사용자 지정</option>
                {PALETTES.map((item, i) => <option key={item.name} value={i}>{item.name}</option>)}
              </select>
            </label>
            <div className="studio-colors">
              {artwork.colors.map((color, index) => (
                <div key={ROLES[index]}>
                  <input type="color" aria-label={`${ROLES[index]} 편집`} value={color}
                    onChange={(event) => editColor(index, event.target.value)} />
                  <button type="button" className="studio-button" aria-pressed={slot === index} onClick={() => setSlot(index)}>{ROLES[index]}</button>
                </div>
              ))}
            </div>
            {target === 'sign' && <p className="studio-contrast">선택한 색과 바탕의 명암비 <b>{contrastRatio(artwork.colors[0], artwork.colors[slot]).toFixed(1)}:1</b></p>}
          </fieldset>
          <fieldset>
            <legend>구도 생성</legend>
            <label className="studio-setting">구도
              <select aria-label="구도" value={settings.motif} onChange={(event) => setSettings({ ...settings, motif: event.target.value as Motif })}>
                {Object.entries(MOTIFS).map(([key, name]) => <option key={key} value={key}>{name}</option>)}
              </select>
            </label>
            <label className="studio-setting">밀도
              <input type="range" min={1} max={5} value={settings.density}
                onChange={(event) => setSettings({ ...settings, density: Number(event.target.value) })} />
            </label>
            <div className="studio-seed-row">
              <label className="studio-setting">시드
                <input type="number" aria-label="시드" min={1} max={999999} value={settings.seed || ''} onChange={(event) =>
                  setSettings({ ...settings, seed: Number(event.target.value) })} />
              </label>
              <button type="button" className="studio-button" onClick={() => setSettings({
                ...settings, seed: Math.floor(Math.random() * 999999) + 1,
              })}>새 시드</button>
            </div>
            <div className="studio-toolbar">
              <button type="button" className="studio-button studio-generate" onClick={generate}>바탕 생성</button>
              <button type="button" className="studio-button" disabled={!artwork.composition}
                onClick={() => commit({ ...artwork, composition: null })}>생성 바탕 제거</button>
            </div>
            <p className="studio-generated" aria-live="polite">
              {artwork.composition ? `${MOTIFS[artwork.composition.motif]} · 시드 ${artwork.composition.seed}` : '그림 아래에 생성 바탕을 깔 수 있습니다.'}
            </p>
          </fieldset>
        </aside>}
      </div>
      <footer className="studio-footer">
        {play ? <button type="button" className="btn btn-ghost" onClick={() => onDone({ palette: [], pattern: '', dataUrl: '' })}>그대로 둘래요</button>
          : <label className="studio-text">작품 설명 <input maxLength={100} value={caption}
            onChange={(event) => setCaption(event.target.value)} placeholder="색과 구도가 이 장소에서 어떤 역할을 하나요? (선택)" /></label>}
        <button type="button" className="btn btn-primary" disabled={!hasArt && (play || target !== 'none')} onClick={finish}>{play ? '그림 붙이기' : '도시에 적용'}</button>
      </footer>
    </div>
  );
}
