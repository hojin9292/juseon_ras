import { useState } from 'react';
import guide from '../../assets/guide.webp';
import { Modal } from '../../ui/Modal';
import { finishTutorial } from '../hooks/useHeartStore';

const CUTS = [
  { title: '네 동네, 여러 이웃', text: '마음 도시는 강변 마을·학교 앞 골목·바닷가 마을·겨울 시장 골목, 네 챕터로 되어 있어요. 이웃의 증언에서 근거를 고르고, 더 확인할 자료를 살펴보세요.' },
  { title: '설계안 비교', text: '세 설계안이 각각 누구에게 도움이 되는지, 어떤 문제가 남는지 비교해 배치하세요.' },
  { title: '미술과 영향 평가', text: '표면을 직접 그리거나 구도를 생성해 편집하고, 주민 반응을 근거로 설계 효과를 평가하세요.' },
];

/** 첫 진입 튜토리얼 (안내 캐릭터 3컷) */
export function Tutorial() {
  const [i, setI] = useState(0);
  const last = i === CUTS.length - 1;
  return (
    <Modal title="마음 도시 설계 과정" size="md">
      <div className="tutorial">
        <div className="tut-scene" aria-live="polite">
          <img className="tut-guide" src={guide} alt="" width="94" height="94" />
          <div className="tut-bubble">
            <strong>{CUTS[i].title}</strong>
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
              {last ? '시작하기' : '다음 →'}
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
