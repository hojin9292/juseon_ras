import { useEffect, useState } from 'react';
import { useGameState } from '../../../game/useGame';
import { ResidentPortrait } from '../ResidentPortrait';
import { GameIcon } from '../../../ui/GameIcon';
import { canSpeak, speakText, stopSpeaking, subscribeSpeech } from '../../speech';
import type { Story } from '../../types';
import { closeRound, goStep } from '../../hooks/useHeartStore';

export function speak(text: string) {
  speakText(text);
}

export function SpeakButton({ text, label = '읽어 주기' }: { text: string; label?: string }) {
  const [speakingText, setSpeakingText] = useState<string | null>(null);
  useEffect(() => (canSpeak ? subscribeSpeech(setSpeakingText) : undefined), []);
  if (!canSpeak) return null;
  const active = speakingText === text;
  return (
    <button
      type="button"
      className={`btn btn-ghost speak-btn${active ? ' is-speaking' : ''}`}
      aria-pressed={active}
      onClick={() => speakText(text)}
      aria-label={active ? `읽기 멈추기: ${text.slice(0, 20)}` : `${label}: ${text.slice(0, 20)}`}
    >
      <GameIcon name="speaker" size={21} /> {active ? '멈추기' : label}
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
  useEffect(() => () => stopSpeaking(), []);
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
