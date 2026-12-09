import { useState } from 'react';
import { BRIEFS } from '../designBriefs';
import { gameStore } from '../../game/gameStore';
import { Modal } from '../../ui/Modal';
import { COLOR_FEELINGS, EMOTIONS, emotionInfo } from '../emotions';
import { ResidentPortrait } from './ResidentPortrait';
import { exportPlayer } from '../save';
import { getStory } from '../stories';
import { findResponse } from '../storyEngine';
import type { HeartSave } from '../types';
import { openPanel, supplement, useHeart } from '../hooks/useHeartStore';
import { ArtThumb } from './ArtThumb';
import { ChapterTabs, inFilter, type ChapterFilter } from './ChapterTabs';
import { currentChapter } from '../storyEngine';
import { SaveError } from './SaveError';
import { playLabel } from '../play';
import { residentTitle } from '../residents';
import { useTeacherSettings } from '../teacher';

function IntensityBar({ n }: { n: number }) {
  return (
    <span className="int-bar" role="img" aria-label={`마음의 크기 5 중 ${n}`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <span key={i} className={i <= n ? 'on' : ''} />
      ))}
    </span>
  );
}

function Summary({ save, filter }: { save: HeartSave; filter: ChapterFilter }) {
  const emoCount = new Map<string, number>();
  const colorCount = new Map<string, number>();
  save.rounds.filter((r) => inFilter(r.storyId, filter)).forEach((r) => {
    if (r.emotion) emoCount.set(r.emotion, (emoCount.get(r.emotion) ?? 0) + 1);
    r.design.palette.forEach((c) => colorCount.set(c, (colorCount.get(c) ?? 0) + 1));
  });
  const maxC = Math.max(1, ...colorCount.values());
  const colors = [...colorCount.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);
  return (
    <div className="diary-summary">
      <div>
        <h3>내가 가장 많이 읽은 감정</h3>
        <div className="emo-cloud">
          {EMOTIONS.filter((e) => emoCount.has(e.key)).map((e) => {
            const n = emoCount.get(e.key)!;
            return (
              <span key={e.key} className="emo-cloud-item" title={`${e.key} ${n}번`} style={{ fontSize: `${20 + n * 10}px` }}>
                {e.emoji}
                <small>{e.key}</small>
              </span>
            );
          })}
          {emoCount.size === 0 && <span className="hint">아직 기록이 없어요.</span>}
        </div>
      </div>
      <div>
        <h3>내가 가장 많이 쓴 색</h3>
        <div className="color-bars">
          {colors.map(([c, n]) => (
            <div key={c} className="color-bar-row" title={COLOR_FEELINGS[c] ?? c}>
              <span className="color-bar" style={{ background: c, width: `${(n / maxC) * 100}%` }} />
              <small>{COLOR_FEELINGS[c]?.split(' · ')[0] ?? c}</small>
            </div>
          ))}
          {colors.length === 0 && <span className="hint">아직 쓴 색이 없어요.</span>}
        </div>
      </div>
    </div>
  );
}

/** 📔 마음 일기장 */
export function Diary() {
  const save = useHeart((s) => s.save);
  const play = useTeacherSettings().roundMode === 'play';
  const [editing, setEditing] = useState<number | null>(null);
  const [text, setText] = useState('');
  const [filter, setFilter] = useState<ChapterFilter>(() => (save ? currentChapter(save) : 'all'));
  if (!save) return null;
  const shown = save.rounds.filter((r) => inFilter(r.storyId, filter)).length;
  return (
    <Modal title={play ? '내 기록' : '마음 일기장'} size="xl" onClose={() => openPanel(null)}>
      <div className="diary">
        <ChapterTabs save={save} value={filter} onChange={setFilter} />
        {shown === 0 && <p className="hint">아직 들은 이야기가 없어요. 지도에서 주민 이름표를 눌러 보세요.</p>}
        <div className="diary-cards">
          {save.rounds.map((r, i) => {
            if (!inFilter(r.storyId, filter)) return null;
            const story = getStory(r.storyId);
            const resp = story ? findResponse(story, r.responseId) : undefined;
            const e = r.emotion ? emotionInfo(r.emotion) : undefined;
            const reactions = r.resolvedReactions ?? resp?.reactions;
            return (
              <article key={i} className="diary-card">
                <header>
                  <span className="r-avatar" aria-hidden="true">
                    <ResidentPortrait avatar={story?.resident.avatar ?? 'neighbor'} />
                  </span>
                  <b>{story?.resident.title}</b>
                </header>
                {e && <div className="diary-emotion">
                  {e.emoji} {e.key} {r.intensity && <IntensityBar n={r.intensity} />}
                </div>}
                <div className="diary-resp">{story && resp && (r.play ? playLabel(story, resp) : resp.label)}</div>
                {r.play && !!reactions?.length && <details className="diary-reason">
                  <summary>이웃이 들려준 말</summary>
                  {reactions.map((reaction, index) => <p key={index}><b>{residentTitle(reaction.residentId)}</b> {reaction.text}</p>)}
                </details>}
                {r.hypothesisIdx !== undefined && <p className="diary-reason">가설 · {BRIEFS[r.storyId]?.readings[r.hypothesisIdx]?.claim}</p>}
                {r.decisionNote && <p className="diary-reason">판단 · {r.decisionNote}</p>}
                <ArtThumb design={r.design} buildType={resp?.buildType} alt={`${story?.resident.title}에게 만든 작품`} />
                {r.design.reason && <p className="diary-reason">{r.design.reason}</p>}
                {r.reflection && <p className="diary-reflection">{r.reflection}</p>}
                {r.supplement && <p className="diary-reflection supplement">{r.supplement}</p>}
                {!play && !r.play && !r.supplement && editing !== i && (
                  <button className="btn btn-secondary small" onClick={() => { setEditing(i); setText(''); }}>
                    한 줄 덧붙이기 (에너지 +5)
                  </button>
                )}
                {editing === i && (
                  <div className="supplement-box">
                    <input
                      aria-label="덧붙일 성찰"
                      maxLength={100}
                      value={text}
                      onChange={(ev) => setText(ev.target.value)}
                      placeholder="다시 생각해 보니…"
                    />
                    <button
                      className="btn btn-primary small"
                      disabled={text.trim().length < 5}
                      onClick={() => {
                        if (supplement(i, text)) setEditing(null);
                      }}
                    >
                      저장
                    </button>
                    <button className="btn btn-ghost small" onClick={() => setEditing(null)}>
                      취소
                    </button>
                    <SaveError />
                  </div>
                )}
              </article>
            );
          })}
        </div>
        {!play && <Summary save={save} filter={filter} />}
        <div className="step-foot">
          <span className="hint">기록은 이 기기에만 저장돼요. 다른 기기로 옮기려면 파일로 저장하세요.</span>
          <button
            className="btn btn-secondary"
            onClick={() => {
              const city = gameStore.get().city;
              if (city) exportPlayer(save, city);
            }}
          >
            내 기록 파일로 저장
          </button>
        </div>
      </div>
    </Modal>
  );
}
