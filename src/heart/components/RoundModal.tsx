import { Modal } from '../../ui/Modal';
import { getStory } from '../stories';
import { closeRound, finishDesign, setStudioDraft, useHeart, type Step } from '../hooks/useHeartStore';
import { playLabel } from '../play';
import { findResponse } from '../storyEngine';
import { DesignEditor } from './DesignEditor';
import { PlayRequest } from './PlayRound';
import { DesignStep } from './steps/DesignStep';
import { EmotionStep } from './steps/EmotionStep';
import { ReflectStep } from './steps/ReflectStep';
import { ResponseStep } from './steps/ResponseStep';
import { StoryStep } from './steps/StoryStep';

const STEP_NO: Record<Step, number> = { story: 1, emotion: 2, response: 3, placing: 3, design: 4, reflect: 5, done: 5 };
const STEP_NAME = ['', '현장 증언', '근거 분석', '설계안 비교', '미술 스튜디오', '영향 평가'];

/** 라운드 모달 — 단계 상태 머신: story → emotion → response → placing → design → reflect → done */
export function RoundModal() {
  const round = useHeart((s) => s.round);
  const save = useHeart((s) => s.save);
  if (!round || !save || round.minimized || round.step === 'placing' || round.step === 'done') return null;
  const story = getStory(round.storyId);
  if (!story) return null;
  if (round.play) {
    const response = round.responseId ? findResponse(story, round.responseId) : undefined;
    if (round.step === 'design' && response) {
      return (
        <Modal title={`${playLabel(story, response)} 꾸미기`} size="lg">
          <DesignEditor play target={response.designTarget} initial={round.studioDraft} onChange={setStudioDraft} onDone={finishDesign} />
        </Modal>
      );
    }
    if (round.step === 'story' || round.step === 'response') {
      return (
        <Modal title={story.resident.title} onClose={closeRound}>
          <PlayRequest story={story} />
        </Modal>
      );
    }
    return null;
  }
  const n = STEP_NO[round.step];
  const dots = (
    <div className="step-dots" aria-label={`${n}/5 단계 · ${STEP_NAME[n]}`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <span key={i} className={`dot ${i <= n ? 'on' : ''}`} aria-hidden="true">
          {i <= n ? '●' : '○'}
        </span>
      ))}
      <span className="dot-text">
        {n}/5 · {STEP_NAME[n]}
      </span>
    </div>
  );
  return (
    <Modal
      title={`${story.resident.title}의 이야기`}
      size={round.step === 'design' ? 'xl' : 'lg'}
      onClose={round.placed ? undefined : closeRound}
      extra={dots}
    >
      <div key={round.step} className="step-wrap">
        {round.step === 'story' && <StoryStep story={story} />}
        {round.step === 'emotion' && <EmotionStep story={story} round={round} />}
        {round.step === 'response' && <ResponseStep story={story} save={save} round={round} />}
        {round.step === 'design' && <DesignStep story={story} round={round} />}
        {round.step === 'reflect' && <ReflectStep story={story} />}
      </div>
    </Modal>
  );
}
