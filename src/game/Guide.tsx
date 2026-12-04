import welcome from '../assets/hojint/welcome.webp';
import reading from '../assets/hojint/reading.webp';
import heart from '../assets/hojint/heart.webp';
import speaking from '../assets/hojint/speaking.webp';
import { useEffect, useState, type ReactNode } from 'react';
import { gameStore } from './gameStore';
import { useGameState } from './useGame';

const portraits = { welcome, reading, heart, speaking };
const guideName = '호진티';

export function HojinMessage({ pose, children }: { pose: keyof typeof portraits; children: ReactNode }) {
  return (
    <div className="tut-scene" aria-live="polite">
      <img className="tut-guide" src={portraits[pose]} alt="" width="112" height="112" />
      <div className="tut-bubble">
        <span className="guide-name">{guideName}</span>
        {children}
      </div>
    </div>
  );
}

/** 좌하단 안내 캐릭터 말풍선 */
export function GuideBubble() {
  const guide = useGameState((s) => s.guide);
  if (!guide) return null;
  return (
    <div className="guide">
      <img className="guide-char" src={speaking} alt="" width="44" height="44" />
      <div className="guide-bubble" role="status">
        <span className="guide-name">{guideName}</span>
        <span>{guide}</span>
      </div>
      <button className="btn btn-ghost icon-btn small guide-dismiss" aria-label="안내 닫기" onClick={() => gameStore.set({ guide: null })}>
        <span aria-hidden="true">×</span>
      </button>
    </div>
  );
}

/** 상단 알림 (민원 등) */
export function Toast() {
  const toast = useGameState((s) => s.toast);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (!toast) return;
    setVisible(true);
    const t = window.setTimeout(() => setVisible(false), 3500);
    return () => window.clearTimeout(t);
  }, [toast]);
  if (!toast || !visible) return null;
  return (
    <div className="toast" role="alert" key={toast.id}>
      {toast.text}
    </div>
  );
}
