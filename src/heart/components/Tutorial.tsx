import { useState } from 'react';
import { Modal } from '../../ui/Modal';
import { finishTutorial } from '../hooks/useHeartStore';

const CUTS = [
  { icon: '🏙️', text: '이 도시엔 마음을 들어 줄 사람이 필요해요.' },
  { icon: '👂', text: '주민 이야기를 듣고 공간으로 답해 주세요.' },
  { icon: '🌈', text: '정답은 없어요. 여러분의 선택이 도시를 만들어요.' },
];

/** 첫 진입 튜토리얼 (안내 캐릭터 3컷) */
export function Tutorial() {
  const [i, setI] = useState(0);
  const last = i === CUTS.length - 1;
  return (
    <Modal title="마음 도시에 온 걸 환영해요" size="md">
      <div className="tutorial">
        <div className="tut-scene" aria-live="polite">
          <span className="tut-char" aria-hidden="true">
            🐥
          </span>
          <div className="tut-bubble">
            <span className="tut-icon" aria-hidden="true">
              {CUTS[i].icon}
            </span>
            <p>{CUTS[i].text}</p>
          </div>
        </div>
        <div className="step-foot">
          <span className="hint">
            {i + 1} / {CUTS.length}
          </span>
          <div className="row-gap">
            {i > 0 && (
              <button className="btn btn-ghost" onClick={() => setI(i - 1)}>
                ← 이전
              </button>
            )}
            <button className="btn btn-primary" data-autofocus onClick={() => (last ? finishTutorial() : setI(i + 1))}>
              {last ? '시작하기 ✨' : '다음 →'}
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
