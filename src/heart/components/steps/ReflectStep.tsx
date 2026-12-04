import { useState } from 'react';
import { BRIEFS } from '../../designBriefs';
import { RESIDENTS, residentTitle } from '../../residents';
import { ResidentPortrait } from '../ResidentPortrait';
import { getStory } from '../../stories';
import type { Reaction, Story } from '../../types';
import { draftReactions, revisitDesign, submitReflection, useHeart } from '../../hooks/useHeartStore';
import { SaveError } from '../SaveError';
import { SpeakButton } from './StoryStep';

export const MOOD_ICON: Record<Reaction['mood'], string> = { warm: '😊', mixed: '😐', cool: '😟' };
export const MOOD_LABEL: Record<Reaction['mood'], string> = { warm: '따뜻한 반응', mixed: '엇갈린 반응', cool: '서운한 반응' };

/** ⑤ 주민 반응 확인 + 한 줄 성찰 */
export function ReflectStep({ story }: { story: Story }) {
  const initialText = useHeart((s) => s.round?.reflectionDraft ?? '');
  const [text, setText] = useState(initialText);
  const storageError = useHeart((s) => s.storageError);
  const previewUnlockId = useHeart((s) => s.previewUnlockId);
  const reactions = draftReactions();
  const len = [...text.trim()].length;
  const prompt = BRIEFS[story.id].review;
  const unlocked = previewUnlockId ? getStory(previewUnlockId) : null;
  return (
    <div className="step step-reflect">
      <ul className="reaction-list" aria-label="주민 반응">
        {reactions.map((r, i) => (
          <li key={i} className={`reaction mood-${r.mood}`}>
            <span className="r-avatar" aria-hidden="true">
              <ResidentPortrait avatar={RESIDENTS[r.residentId]?.avatar ?? 'neighbor'} />
            </span>
            <span className="r-body">
              <b>{residentTitle(r.residentId)}</b> “{r.text}”
            </span>
            <span className="r-mood" title={MOOD_LABEL[r.mood]}>
              {MOOD_ICON[r.mood]}
              <span className="sr-only">{MOOD_LABEL[r.mood]}</span>
            </span>
          </li>
        ))}
      </ul>
      {unlocked && (
        <p className="notice">
          💬 {unlocked.resident.title}에게도 할 말이 생겼어요. 성찰을 마치면 들어 볼 수 있어요.
        </p>
      )}
      <label className="reflect-box">
        <span className="q">
          {prompt} <SpeakButton text={prompt} label="질문 듣기" />
        </span>
        <textarea
          value={text}
          maxLength={200}
          rows={3}
          onChange={(e) => setText(e.target.value)}
          placeholder="관찰된 반응, 남은 문제, 다음에 확인할 기준을 연결해 작성하세요."
        />
        <span className="count">
          {len}/200 · 최소 30자
        </span>
      </label>
      <SaveError />
      <div className="step-foot">
        <button className="btn btn-ghost" onClick={() => revisitDesign(text)}>
          ← 디자인 다시 보기
        </button>
        {storageError && (
          <button className="btn btn-secondary" disabled={len < 30} onClick={() => submitReflection(text, true)}>
            이 기록을 파일로 저장
          </button>
        )}
        <button className="btn btn-primary" disabled={len < 30} onClick={() => submitReflection(text)}>
          평가 제출
        </button>
      </div>
    </div>
  );
}
