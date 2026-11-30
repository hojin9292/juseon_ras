import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { COLOR_FEELINGS, COOL_COLORS, NEUTRAL_COLORS, WARM_COLORS, emotionInfo } from '../emotions';
import type { Emotion, RoundDesign } from '../types';

export type Cells = (string | null)[];
export type Target = 'wall' | 'mural' | 'sign';

export const DIMS: Record<Target, [number, number]> = { mural: [16, 8], wall: [8, 8], sign: [12, 6] };
export const EMPTY_BG: Record<Target, string> = { mural: '#F3EDE2', wall: '#FFF8EE', sign: '#FAF3DD' };

type StampKey = 'heart' | 'wave' | 'flower' | 'star';
const STAMPS: Record<StampKey, { label: string; emoji: string; mask: number[][] }> = {
  heart: { label: '하트', emoji: '❤️', mask: [[1, 0, 1], [1, 1, 1], [0, 1, 0]] },
  wave: { label: '물결', emoji: '🌊', mask: [[0, 0, 0], [1, 0, 1], [0, 1, 0]] },
  flower: { label: '꽃', emoji: '🌸', mask: [[0, 1, 0], [1, 2, 1], [0, 1, 0]] },
  star: { label: '별', emoji: '⭐', mask: [[1, 0, 1], [0, 1, 0], [1, 0, 1]] },
};

type Tool = 'brush' | 'fill' | 'eraser' | 'stamp';
const HISTORY_MAX = 20;

/** 그리드 → dataUrl (픽셀 아트: 셀당 16px, 스무딩 끔, webp 0.8) */
export function renderCells(cells: Cells, cols: number, rows: number, bg: string): string {
  const px = 16;
  const c = document.createElement('canvas');
  c.width = cols * px;
  c.height = rows * px;
  const ctx = c.getContext('2d');
  if (!ctx) return '';
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, c.width, c.height);
  cells.forEach((col, i) => {
    if (!col) return;
    ctx.fillStyle = col;
    ctx.fillRect((i % cols) * px, Math.floor(i / cols) * px, px, px);
  });
  const webp = c.toDataURL('image/webp', 0.8);
  return webp.startsWith('data:image/webp') ? webp : c.toDataURL('image/png');
}

export function floodFill(cells: Cells, cols: number, rows: number, start: number, color: string | null): Cells {
  const target = cells[start];
  if (target === color) return cells;
  const out = [...cells];
  const stack = [start];
  while (stack.length) {
    const i = stack.pop()!;
    if (out[i] !== target) continue;
    out[i] = color;
    const x = i % cols;
    const y = Math.floor(i / cols);
    if (x > 0) stack.push(i - 1);
    if (x < cols - 1) stack.push(i + 1);
    if (y > 0) stack.push(i - cols);
    if (y < rows - 1) stack.push(i + cols);
  }
  return out;
}

export function Palette({
  selected,
  onPick,
  multi,
}: {
  selected: string[];
  onPick: (c: string) => void;
  multi?: boolean;
}) {
  const group = (title: string, colors: string[]) => (
    <div className="pal-group">
      <div className="pal-title">{title}</div>
      <div className="pal-row">
        {colors.map((c) => {
          const on = selected.includes(c);
          return (
            <button
              key={c}
              className={`swatch ${on ? 'on' : ''}`}
              style={{ background: c }}
              title={COLOR_FEELINGS[c]}
              aria-label={COLOR_FEELINGS[c]}
              aria-pressed={on}
              onClick={() => onPick(c)}
            >
              {on && multi && <span className="sw-check">✓</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
  return (
    <div className="palette">
      {group('🔥 따뜻한 색', WARM_COLORS)}
      {group('💧 차가운 색', COOL_COLORS)}
      {group('⚪ 중립 색', NEUTRAL_COLORS)}
    </div>
  );
}

function EmotionBadge({ emotion }: { emotion: Emotion }) {
  const e = emotionInfo(emotion);
  return (
    <div className="emotion-badge">
      내가 ②에서 고른 감정:{' '}
      <b>
        {e.emoji} {e.key}
      </b>
    </div>
  );
}

function ReasonInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <label className="reason">
      <span>이 색을 고른 이유 (선택)</span>
      <input maxLength={30} value={value} onChange={(e) => onChange(e.target.value)} placeholder="예: 할머니 마음이 따뜻해지길 바라서" />
      <small>{[...value].length}/30</small>
    </label>
  );
}

/** designTarget이 none일 때: 색 3개 고르기 → 건물 틴트 */
export function PalettePicker({ emotion, onDone }: { emotion: Emotion; onDone: (d: RoundDesign) => void }) {
  const [picked, setPicked] = useState<string[]>([]);
  const [reason, setReason] = useState('');
  const toggle = (c: string) =>
    setPicked((p) => (p.includes(c) ? p.filter((x) => x !== c) : p.length >= 3 ? [...p.slice(1), c] : [...p, c]));
  return (
    <div className="step step-design">
      <EmotionBadge emotion={emotion} />
      <p className="q">이 공간에 어울리는 색 3개를 골라 주세요.</p>
      <div className="picker-layout">
        <Palette selected={picked} onPick={toggle} multi />
        <div className="picker-preview" aria-label="고른 색 미리보기">
          {[0, 1, 2].map((i) => (
            <div key={i} className="pv-swatch" style={{ background: picked[i] ?? 'transparent' }}>
              {picked[i] ? COLOR_FEELINGS[picked[i]]?.split(' · ')[1] : '?'}
            </div>
          ))}
        </div>
      </div>
      <div className="step-foot">
        <ReasonInput value={reason} onChange={setReason} />
        <button
          className="btn btn-primary"
          disabled={picked.length < 3}
          onClick={() => onDone({ palette: picked, pattern: '', dataUrl: '', reason: reason.trim() || undefined })}
        >
          완성 ✓
        </button>
      </div>
    </div>
  );
}

/** ④ 직접 디자인: 그리드 픽셀 에디터 */
export function DesignEditor({
  target,
  emotion,
  initial,
  onChange,
  onDone,
}: {
  target: Target;
  emotion: Emotion;
  initial?: Cells;
  onChange?: (cells: Cells) => void;
  onDone: (d: RoundDesign) => void;
}) {
  const [cols, rows] = DIMS[target];
  const [cells, setCells] = useState<Cells>(() =>
    initial && initial.length === cols * rows ? initial : Array(cols * rows).fill(null),
  );
  const [history, setHistory] = useState<Cells[]>([]);
  const [tool, setTool] = useState<Tool>('brush');
  const [stamp, setStamp] = useState<StampKey>('heart');
  const [color, setColor] = useState<string>(WARM_COLORS[1]);
  const [stamps, setStamps] = useState<Set<StampKey>>(new Set());
  const [reason, setReason] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);
  const [size, setSize] = useState(32);
  const boxRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const drawing = useRef(false);
  const cellsRef = useRef(cells);
  cellsRef.current = cells;

  useEffect(() => onChange?.(cells), [cells, onChange]);

  useLayoutEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const measure = () => {
      const w = el.clientWidth - 4;
      const h = el.clientHeight - 4;
      setSize(Math.max(28, Math.min(52, Math.floor(Math.min(w / cols, h / rows)))));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [cols, rows]);

  const pushHistory = () => setHistory((h) => [...h.slice(-(HISTORY_MAX - 1)), cellsRef.current]);

  const indexAt = (clientX: number, clientY: number): number | null => {
    const g = gridRef.current;
    if (!g) return null;
    const r = g.getBoundingClientRect();
    const x = Math.floor(((clientX - r.left) / r.width) * cols);
    const y = Math.floor(((clientY - r.top) / r.height) * rows);
    if (x < 0 || y < 0 || x >= cols || y >= rows) return null;
    return y * cols + x;
  };

  const paint = (i: number, continuing: boolean) => {
    setCells((prev) => {
      if (tool === 'brush' || tool === 'eraser') {
        const v = tool === 'brush' ? color : null;
        if (prev[i] === v) return prev;
        const out = [...prev];
        out[i] = v;
        return out;
      }
      if (continuing) return prev;
      if (tool === 'fill') return floodFill(prev, cols, rows, i, color);
      // stamp
      const out = [...prev];
      const cx = i % cols;
      const cy = Math.floor(i / cols);
      STAMPS[stamp].mask.forEach((row, dy) =>
        row.forEach((m, dx) => {
          const x = cx + dx - 1;
          const y = cy + dy - 1;
          if (!m || x < 0 || y < 0 || x >= cols || y >= rows) return;
          out[y * cols + x] = m === 2 ? '#F6BD60' : color;
        }),
      );
      return out;
    });
    if (tool === 'stamp' && !continuing) setStamps((s) => new Set(s).add(stamp));
  };

  const undo = () => {
    if (history.length === 0) return;
    setCells(history[history.length - 1]);
    setHistory(history.slice(0, -1));
  };

  const finish = () => {
    const used = Array.from(new Set(cells.filter((c): c is string => !!c)));
    onDone({
      palette: used,
      pattern: Array.from(stamps).join(','),
      dataUrl: renderCells(cells, cols, rows, EMPTY_BG[target]),
      reason: reason.trim() || undefined,
    });
  };

  const tools: { key: Tool; icon: string; label: string }[] = [
    { key: 'brush', icon: '🖌️', label: '붓' },
    { key: 'fill', icon: '🪣', label: '채우기' },
    { key: 'eraser', icon: '🧽', label: '지우개' },
  ];
  const targetName = target === 'mural' ? '벽화' : target === 'wall' ? '외벽' : '안내판';
  const empty = cells.every((c) => !c);

  return (
    <div className="step step-design">
      <div className="design-head">
        <EmotionBadge emotion={emotion} />
        <span className="hint">
          {targetName}을(를) 직접 칠해 주세요 ({cols}×{rows})
        </span>
      </div>
      <div className="editor">
        <div className="editor-canvas" ref={boxRef}>
          <div
            ref={gridRef}
            className="grid"
            role="img"
            aria-label={`${targetName} 그리기 칸 ${cols}×${rows}`}
            style={{
              gridTemplateColumns: `repeat(${cols}, ${size}px)`,
              gridTemplateRows: `repeat(${rows}, ${size}px)`,
              background: EMPTY_BG[target],
            }}
            onPointerDown={(e) => {
              const i = indexAt(e.clientX, e.clientY);
              if (i === null) return;
              try {
                e.currentTarget.setPointerCapture(e.pointerId);
              } catch {
                /* 일부 환경에서 포인터 캡처 불가 — 그리기는 계속 */
              }
              drawing.current = true;
              pushHistory();
              paint(i, false);
            }}
            onPointerMove={(e) => {
              if (!drawing.current) return;
              const i = indexAt(e.clientX, e.clientY);
              if (i !== null) paint(i, true);
            }}
            onPointerUp={() => {
              drawing.current = false;
            }}
            onPointerCancel={() => {
              drawing.current = false;
            }}
          >
            {cells.map((c, i) => (
              <div key={i} className="cell" style={c ? { background: c } : undefined} />
            ))}
          </div>
        </div>
        <div className="editor-tools">
          <div className="tool-row" role="toolbar" aria-label="그리기 도구">
            {tools.map((t) => (
              <button
                key={t.key}
                className={`tbtn ${tool === t.key ? 'on' : ''}`}
                aria-pressed={tool === t.key}
                onClick={() => setTool(t.key)}
              >
                <span aria-hidden="true">{t.icon}</span> {t.label}
              </button>
            ))}
          </div>
          <div className="tool-row" role="toolbar" aria-label="문양 스탬프">
            {(Object.keys(STAMPS) as StampKey[]).map((k) => (
              <button
                key={k}
                className={`tbtn ${tool === 'stamp' && stamp === k ? 'on' : ''}`}
                aria-pressed={tool === 'stamp' && stamp === k}
                onClick={() => {
                  setTool('stamp');
                  setStamp(k);
                }}
              >
                <span aria-hidden="true">{STAMPS[k].emoji}</span> {STAMPS[k].label}
              </button>
            ))}
          </div>
          <Palette
            selected={[color]}
            onPick={(c) => {
              setColor(c);
              if (tool === 'eraser') setTool('brush');
            }}
          />
          <div className="tool-row">
            <button className="tbtn" onClick={undo} disabled={history.length === 0}>
              ↩️ 되돌리기
            </button>
            {!confirmClear ? (
              <button className="tbtn" onClick={() => setConfirmClear(true)} disabled={empty}>
                🗑️ 전체 지우기
              </button>
            ) : (
              <span className="confirm">
                정말 지울까요?
                <button
                  className="tbtn danger"
                  onClick={() => {
                    pushHistory();
                    setCells(Array(cols * rows).fill(null));
                    setConfirmClear(false);
                  }}
                >
                  지우기
                </button>
                <button className="tbtn" onClick={() => setConfirmClear(false)}>
                  취소
                </button>
              </span>
            )}
          </div>
        </div>
      </div>
      <div className="step-foot">
        <ReasonInput value={reason} onChange={setReason} />
        <div className="row-gap">
          {empty && <span className="hint">한 칸 이상 칠해 주세요.</span>}
          <button className="btn btn-primary" disabled={empty} onClick={finish}>
            완성 ✓
          </button>
        </div>
      </div>
    </div>
  );
}
