import { BRIEFS } from '../../designBriefs';
import { canSupplementAny } from '../../storyEngine';
import type { HeartSave, Story } from '../../types';
import { chooseResponse, closeRound, goStep, openPanel, setDecision, type RoundDraft } from '../../hooks/useHeartStore';

export function ResponseStep({ story, save, round }: { story: Story; save: HeartSave; round: RoundDraft }) {
  const affordable = (cost: number) => story.final || cost <= save.energy;
  const candidate = story.responses.find((item) => item.id === round.candidateId);
  const note = round.decisionNote ?? '';
  const ready = !!candidate && affordable(candidate.cost) && [...note.trim()].length >= 16;
  const brief = BRIEFS[story.id];
  return (
    <div className="step critical-step step-response">
      <p className="case-context">{brief.conflict}</p>
      <fieldset className="response-grid">
        <legend className="q">세 설계안의 효과와 남는 문제</legend>
        {story.responses.map((item) => {
          const tradeoff = brief.options[item.id as keyof typeof brief.options];
          const ok = affordable(item.cost);
          return (
            <button key={item.id} className="response-card" type="button"
              aria-pressed={candidate?.id === item.id} onClick={() => setDecision(item.id, note)}>
              <span className="resp-cost">에너지 {item.cost}{!ok && ' · 예산 초과'}</span>
              <strong className="resp-label">{item.label.replace(/^[^가-힣A-Za-z0-9"']+\s*/u, '')}</strong>
              <span className="tradeoff"><b>기대 효과</b>{tradeoff.gain}</span>
              <span className="tradeoff"><b>남는 문제</b>{tradeoff.cost}</span>
            </button>
          );
        })}
      </fieldset>
      {story.responses.every((item) => !affordable(item.cost)) && canSupplementAny(save) && (
        <p className="notice">설계 비용을 충당하려면 이전 라운드의 평가를 보완하세요.
          <button className="btn btn-secondary" onClick={() => { closeRound(); openPanel('diary'); }}>일기장 열기</button>
        </p>
      )}
      <label className="decision-note">
        <strong>설계 판단 기록</strong>
        <span className="hint">어느 이용자를 우선하나요? 그 선택 때문에 남는 문제 하나를 함께 적으세요. (최소 16자)</span>
        <textarea rows={2} maxLength={180} value={note} aria-label="설계 판단 기록"
          placeholder={candidate ? '예: 매일 지나는 주민을 우선하고, 밤 시간 소음은 계속 살펴볼게요.' : '먼저 위에서 설계안 하나를 고르세요.'}
          disabled={!candidate} onChange={(event) => candidate && setDecision(candidate.id, event.target.value)} />
      </label>
      <div className="step-foot">
        <button className="btn btn-ghost" onClick={() => goStep('emotion')}>← 근거 분석</button>
        <span className={`foot-progress ${note.trim().length >= 16 ? 'done' : ''}`} aria-live="polite">
          {candidate ? `✍️ ${Math.min(note.trim().length, 16)} / 16자` : '① 설계안 고르기'}
        </span>
        <button className="btn btn-primary" disabled={!ready} onClick={() => candidate && chooseResponse(candidate.id)}>지도에서 배치 →</button>
      </div>
    </div>
  );
}
