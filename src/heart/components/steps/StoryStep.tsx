import { useEffect, useState } from 'react';
import { useGameState } from '../../../game/useGame';
import { ResidentPortrait } from '../ResidentPortrait';
import { GameIcon } from '../../../ui/GameIcon';
import type { Story } from '../../types';
import { closeRound, goStep } from '../../hooks/useHeartStore';

const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;

export function speak(text: string) {
  if (!canSpeak) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'ko-KR';
  u.rate = 0.95;
  window.speechSynthesis.speak(u);
}

export function SpeakButton({ text, label = '읽어 주기' }: { text: string; label?: string }) {
  if (!canSpeak) return null;
  return (
    <button className="btn btn-ghost" onClick={() => speak(text)} aria-label={`${label}: ${text.slice(0, 20)}`}>
      <GameIcon name="speaker" size={21} /> {label}
    </button>
  );
}

/** ① 사연 카드: 한 문장씩 0.8초 간격으로 등장 */
export function StoryStep({ story }: { story: Story }) {
  const reduced = useGameState((s) => s.reducedMotion);
  const [shown, setShown] = useState(reduced ? story.text.length : 1);
  useEffect(() => {
    if (shown >= story.text.length) return;
    const t = window.setTimeout(() => setShown((n) => n + 1), 800);
    return () => window.clearTimeout(t);
  }, [shown, story.text.length]);
  useEffect(() => () => { if (canSpeak) window.speechSynthesis.cancel(); }, []);
  const done = shown >= story.text.length;
  return (
    <div className="step step-story">
      <div className="story-layout">
        <div className="story-avatar">
          <div className="avatar-big" aria-hidden="true">
            <ResidentPortrait avatar={story.resident.avatar} />
          </div>
          <div className="resident-name">{story.resident.title}</div>
          {story.resident.age && story.resident.age !== '나' && <div className="resident-age">{story.resident.age}</div>}
        </div>
        <div className="story-text" aria-live="polite">
          {story.text.slice(0, shown).map((line, i) => (
            <p key={i} className={`story-line ${reduced ? '' : 'typing'}`}>
              “{line}”
            </p>
          ))}
        </div>
      </div>
      <div className="step-foot">
        <button className="btn btn-ghost" onClick={() => closeRound()}>
          ← 닫기
        </button>
        <div className="row-gap">
          <SpeakButton text={story.text.join(' ')} />
          {!done && (
            <button className="btn btn-ghost" onClick={() => setShown(story.text.length)}>
              건너뛰기
            </button>
          )}
          <button className="btn btn-primary" disabled={!done} onClick={() => goStep('emotion')}>
            다음 →
          </button>
        </div>
      </div>
    </div>
  );
}
