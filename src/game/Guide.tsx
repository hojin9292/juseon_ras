import guidePortrait from '../assets/guide.webp';
import { useEffect, useState } from 'react';
import { gameStore } from './gameStore';
import { useGameState } from './useGame';

/** 좌하단 안내 캐릭터 말풍선 */
export function GuideBubble() {
  const guide = useGameState((s) => s.guide);
  if (!guide) return null;
  return (
    <div className="guide" role="status" aria-live="polite">
      <img className="guide-char" src={guidePortrait} alt="" width="58" height="58" />
      <div className="guide-bubble">
        <span>{guide}</span>
        <button className="btn btn-ghost icon-btn small" aria-label="안내 닫기" onClick={() => gameStore.set({ guide: null })}>
          ✕
        </button>
      </div>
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
