import { BRIEFS } from '../../designBriefs';
import { EMOTIONS } from '../../emotions';
import type { Story } from '../../types';
import { goStep, setEmotion, type RoundDraft } from '../../hooks/useHeartStore';

export function EmotionStep({ story, round }: { story: Story; round: RoundDraft }) {
  const brief = BRIEFS[story.id];
  const reading = round.hypothesisIdx === undefined ? undefined : brief.readings[round.hypothesisIdx];
  const ready = !!reading && round.emotion !== undefined && round.evidenceIdx !== undefined;
  return (
    <div className="step critical-step step-emotion">
      <p className="case-context">{brief.conflict}</p>
      <fieldset className="hypotheses">
        <legend className="q">우선 검토할 해석</legend>
        {brief.readings.map((item, i) => (
          <button key={item.claim} type="button" className="hypothesis-btn" aria-pressed={round.hypothesisIdx === i}
            onClick={() => setEmotion({ hypothesisIdx: i })}>{item.claim}</button>
        ))}
      </fieldset>
      <fieldset className="evidence">
        <legend className="q">해석을 뒷받침하는 증언</legend>
        {story.text.map((line, i) => (
          <button key={line} className={`evidence-btn ${round.evidenceIdx === i ? 'on' : ''}`}
            aria-pressed={round.evidenceIdx === i} onClick={() => setEmotion({ evidenceIdx: i })}>“{line}”</button>
        ))}
      </fieldset>
      <fieldset className="emotion-grid">
        <legend className="q">증언에서 읽은 감정</legend>
        {EMOTIONS.map((item) => (
          <button key={item.key} type="button" className="emotion-card" aria-pressed={round.emotion === item.key}
            title={item.desc} onClick={() => setEmotion({ emotion: item.key })}>{item.key}</button>
        ))}
      </fieldset>
      <label className="analysis-intensity">
        감정의 강도
        <input type="range" min={1} max={5} value={round.intensity}
          onChange={(event) => setEmotion({ intensity: Number(event.target.value) as RoundDraft['intensity'] })} />
        <output>{round.intensity} / 5</output>
      </label>
      {reading && <div className="evidence-check" aria-live="polite"><strong>추가로 확인할 자료</strong><p>{reading.verify}</p></div>}
      <div className="step-foot">
        <button className="btn btn-ghost" onClick={() => goStep('story')}>← 증언</button>
        <ul className="foot-checklist" aria-label="고른 항목">
          <li className={reading ? 'done' : ''}>{reading ? '✓' : '○'} 해석</li>
          <li className={round.evidenceIdx !== undefined ? 'done' : ''}>{round.evidenceIdx !== undefined ? '✓' : '○'} 증언</li>
          <li className={round.emotion !== undefined ? 'done' : ''}>{round.emotion !== undefined ? '✓' : '○'} 감정</li>
        </ul>
        <button className="btn btn-primary" disabled={!ready} onClick={() => goStep('response')}>설계안 비교 →</button>
      </div>
    </div>
  );
}
