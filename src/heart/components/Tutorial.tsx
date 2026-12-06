import { useState } from 'react';
import { HojinMessage } from '../../game/Guide';
import { Modal } from '../../ui/Modal';
import { finishTutorial } from '../hooks/useHeartStore';
import { useTeacherSettings } from '../teacher';
import { SaveError } from './SaveError';
import { SpeakButton } from './steps/StoryStep';

const WELCOME = '지도에서 친구 얼굴을 눌러요. 함께 동네를 꾸미고 길 잇기에도 도전해요!';

const CUTS = [
  { pose: 'welcome', title: '열 동네, 여러 이웃', text: '지도에서 이웃을 눌러 이야기를 들어 보세요. 증언에서 근거를 고르고, 어떤 자료를 더 확인하면 좋을지 살펴봐요.' },
  { pose: 'reading', title: '설계안 비교', text: '세 설계안이 각각 누구에게 도움이 되는지, 어떤 문제가 남는지 비교하고 공간을 배치해 보세요.' },
  { pose: 'heart', title: '미술과 영향 평가', text: '직접 그리거나 구도를 만들어 공간을 꾸며요. 주민 반응을 살펴보고 내가 내린 결정에 대해 한 줄을 남겨요.' },
] as const;

/** 첫 진입 튜토리얼 (안내 캐릭터 3컷) */
export function Tutorial() {
  const play = useTeacherSettings().roundMode === 'play';
  const [i, setI] = useState(0);
  const last = i === CUTS.length - 1;
  if (play) {
    return (
      <Modal title="마음 도시에 온 걸 환영해요" size="md">
        <div className="tutorial">
          <HojinMessage pose="welcome"><p>{WELCOME}</p></HojinMessage>
          <SaveError />
          <div className="step-foot">
            <SpeakButton text={WELCOME} label="듣기" />
            <button className="btn btn-primary" data-autofocus onClick={finishTutorial}>시작하기</button>
          </div>
        </div>
      </Modal>
    );
  }
  return (
    <Modal title="마음 도시 설계 과정" size="md">
      <div className="tutorial">
        <HojinMessage pose={CUTS[i].pose}>
          <strong>{CUTS[i].title}</strong>
          <p>{CUTS[i].text}</p>
        </HojinMessage>
        <SaveError />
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
