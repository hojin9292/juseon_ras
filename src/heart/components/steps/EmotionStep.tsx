import { EMOTIONS } from '../../emotions';
import type { Emotion, Story } from '../../types';
import { goStep, setEmotion, type RoundDraft } from '../../hooks/useHeartStore';

const INTENSITY_LABEL = ['', '조금', '약간', '보통', '많이', '아주 많이'];

/** ② 감정 읽기: 감정 1개 + 강도 + 근거 문장 (정답 판정 없음) */
export function EmotionStep({ story, round }: { story: Story; round: RoundDraft }) {
  const ready = round.emotion !== undefined && round.evidenceIdx !== undefined;
  const question = story.final ? '지금 나의 마음은 어떤가요?' : `${story.resident.title}의 마음은 어땠을까요?`;
  return (
    <div className="step step-emotion">
      <fieldset className="emotion-grid">
        <legend className="q">{question}</legend>
        {EMOTIONS.map((e) => {
          const on = round.emotion === e.key;
          return (
            <button
              key={e.key}
              className={`emotion-card ${on ? 'on' : ''}`}
              style={{ ['--ec' as string]: e.color }}
              aria-pressed={on}
              title={e.desc}
              onClick={() => setEmotion({ emotion: e.key as Emotion })}
            >
              <span className="emo" aria-hidden="true">
                {e.emoji}
              </span>
              <span className="emo-word">{e.key}</span>
              <span className="emo-desc">{e.desc}</span>
            </button>
          );
        })}
      </fieldset>
      <div className="intensity">
        <label htmlFor="intensity">마음의 크기</label>
        <span className="int-end">조금</span>
        <input
          id="intensity"
          type="range"
          min={1}
          max={5}
          step={1}
          value={round.intensity}
          aria-valuetext={INTENSITY_LABEL[round.intensity]}
          onChange={(ev) => setEmotion({ intensity: Number(ev.target.value) as RoundDraft['intensity'] })}
        />
        <span className="int-end">아주 많이</span>
        <b className="int-now">{INTENSITY_LABEL[round.intensity]}</b>
      </div>
      <fieldset className="evidence">
        <legend className="q">어느 문장에서 그렇게 느꼈나요?</legend>
        {story.text.map((line, i) => (
          <button
            key={i}
            className={`evidence-btn ${round.evidenceIdx === i ? 'on' : ''}`}
            aria-pressed={round.evidenceIdx === i}
            onClick={() => setEmotion({ evidenceIdx: i })}
          >
            “{line}”
          </button>
        ))}
      </fieldset>
      <div className="step-foot">
        <button className="btn btn-ghost" onClick={() => goStep('story')}>
          ← 이전
        </button>
        <div className="row-gap">
          {ready && <span className="soft-reply">🐥 그렇게 읽었군요.</span>}
          {!ready && <span className="hint">감정과 문장을 하나씩 골라 주세요.</span>}
          <button className="btn btn-primary" disabled={!ready} onClick={() => goStep('response')}>
            다음 →
          </button>
        </div>
      </div>
    </div>
  );
}
