import { useState } from 'react';
import { RESIDENTS, residentTitle } from '../../residents';
import { ResidentPortrait } from '../ResidentPortrait';
import { getStory } from '../../stories';
import { reflectionBonus } from '../../storyEngine';
import type { Reaction, Story } from '../../types';
import { draftReactions, goStep, submitReflection, useHeart } from '../../hooks/useHeartStore';
import { SpeakButton } from './StoryStep';

export const MOOD_ICON: Record<Reaction['mood'], string> = { warm: '😊', mixed: '😐', cool: '😟' };
export const MOOD_LABEL: Record<Reaction['mood'], string> = { warm: '따뜻한 반응', mixed: '엇갈린 반응', cool: '서운한 반응' };

/** ⑤ 주민 반응 확인 + 한 줄 성찰 */
export function ReflectStep({ story }: { story: Story }) {
  const [text, setText] = useState('');
  const previewUnlockId = useHeart((s) => s.previewUnlockId);
  const reactions = draftReactions();
  const len = [...text.trim()].length;
  const bonus = reflectionBonus(text);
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
          {story.reflectionPrompt} <SpeakButton text={story.reflectionPrompt} label="질문 듣기" />
        </span>
        <textarea
          value={text}
          maxLength={200}
          rows={3}
          onChange={(e) => setText(e.target.value)}
          placeholder="내 생각을 한두 문장으로 적어 보세요."
        />
        <span className="count">
          {len}/200 {len < 10 ? '· 한 문장이면 충분해요.' : bonus === 15 ? '· 💗+15' : '· 💗+10 (30자 이상이면 +15)'}
        </span>
      </label>
      <div className="step-foot">
        <button className="btn btn-ghost" onClick={() => goStep('design')}>
          ← 디자인 다시 보기
        </button>
        <button className="btn btn-primary" disabled={len < 10} onClick={() => submitReflection(text)}>
          제출하고 마음 에너지 받기 💗
        </button>
      </div>
    </div>
  );
}
