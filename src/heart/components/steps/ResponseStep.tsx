import { HEART_LOOKS } from '../../../game/buildings';
import { canSupplementAny } from '../../storyEngine';
import type { HeartSave, Story } from '../../types';
import { chooseResponse, closeRound, goStep, openPanel } from '../../hooks/useHeartStore';

/** ③ 공간으로 응답: 3가지 중 선택 → 지도 배치 모드 */
export function ResponseStep({ story, save }: { story: Story; save: HeartSave }) {
  const affordable = (cost: number) => story.final || cost <= save.energy;
  const none = story.responses.every((r) => !affordable(r.cost));
  return (
    <div className="step step-response">
      <p className="q">어떤 공간으로 마음에 답해 볼까요?</p>
      <div className="response-grid">
        {story.responses.map((r) => {
          const ok = affordable(r.cost);
          return (
            <button
              key={r.id}
              className="response-card"
              disabled={!ok}
              title={ok ? r.desc : `마음 에너지가 부족해요 (필요 💗${r.cost}, 지금 💗${save.energy})`}
              onClick={() => chooseResponse(r.id)}
            >
              <span className="resp-icon" aria-hidden="true">
                {HEART_LOOKS[r.buildType]?.emoji}
              </span>
              <span className="resp-label">{r.label}</span>
              <span className="resp-desc">{r.desc}</span>
              <span className="resp-cost">{story.final ? '💗 0 (나를 위한 공간)' : `💗 ${r.cost}`}</span>
              {!ok && <span className="resp-lack">에너지 부족</span>}
            </button>
          );
        })}
      </div>
      {none && (
        <div className="notice" role="status">
          이전 주민 이야기를 돌아보며 성찰을 더 써 볼까요?
          {canSupplementAny(save) && (
            <button
              className="btn btn-secondary"
              onClick={() => {
                closeRound();
                openPanel('diary');
              }}
            >
              📔 마음 일기장 열기
            </button>
          )}
        </div>
      )}
      <div className="step-foot">
        <button className="btn btn-ghost" onClick={() => goStep('emotion')}>
          ← 이전
        </button>
        <span className="hint">고르면 지도에서 놓을 자리를 정해요.</span>
      </div>
    </div>
  );
}
