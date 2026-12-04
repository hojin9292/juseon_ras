import guide from '../../assets/guide.webp';
import { Modal } from '../../ui/Modal';
import { CHAPTERS } from '../chapters';
import { chapterCompletedCount, currentChapter, isChapterDone, isChapterOpen } from '../storyEngine';
import { chapterStories } from '../stories';
import { useTeacherSettings } from '../teacher';
import { finishChapterIntro, goChapter, openPanel, useHeart } from '../hooks/useHeartStore';
import { getChapter } from '../chapters';

/** 📚 챕터 지도: 네 동네의 진행 상태와 이동 */
export function ChapterMap() {
  const save = useHeart((s) => s.save);
  const settings = useTeacherSettings();
  if (!save) return null;
  const current = currentChapter(save);
  return (
    <Modal title="📚 챕터 지도" size="lg" onClose={() => openPanel(null)}>
      <div className="chapter-map">
        <p className="hint">동네마다 다른 이웃과 이야기가 기다리고 있어요. 챕터를 바꿔도 기록은 그대로 남아요.</p>
        <ol className="chapter-list">
          {CHAPTERS.map((c) => {
            const done = isChapterDone(save, c.id);
            const open = isChapterOpen(save, c.id, settings.chapterMode);
            const here = c.id === current;
            const heard = chapterCompletedCount(save, c.id);
            const all = chapterStories(c.id);
            const base = all.filter((s) => !s.locked).length;
            return (
              <li key={c.id} className={`chapter-item theme-${c.id} ${here ? 'here' : ''} ${open ? '' : 'locked'}`}>
                <span className="chapter-item-icon" aria-hidden="true">{open ? c.icon : '🔒'}</span>
                <div className="chapter-item-copy">
                  <span className="chapter-item-no">챕터 {c.no} · {c.season}</span>
                  <strong>{c.title}</strong>
                  <span className="chapter-item-summary">{c.summary}</span>
                  <span className="chapter-item-state">
                    {done ? '✅ 완성했어요' : !open ? '앞 챕터를 마치면 열려요' : heard > 0 ? `이야기 ${heard}개 들음` : `이야기 ${base}~${all.length}개`}
                  </span>
                </div>
                {here ? (
                  <button className="btn btn-secondary" onClick={() => openPanel(null)}>지금 여기 ✓</button>
                ) : (
                  <button className="btn btn-primary" disabled={!open} onClick={() => goChapter(c.id)}>
                    {!open ? '🔒 잠김' : done ? '다시 둘러보기' : heard > 0 ? '이어하기 →' : '떠나기 →'}
                  </button>
                )}
              </li>
            );
          })}
        </ol>
      </div>
    </Modal>
  );
}

/** 챕터를 처음 열 때 보여 주는 소개 카드 */
export function ChapterIntro() {
  const save = useHeart((s) => s.save);
  if (!save) return null;
  const c = getChapter(currentChapter(save));
  return (
    <Modal title={`챕터 ${c.no} · ${c.title}`} size="md" className={`chapter-intro theme-${c.id}`}>
      <div className="tutorial">
        <div className="chapter-intro-banner" aria-hidden="true">
          <span>{c.icon}</span>
          <b>{c.season}</b>
        </div>
        <div className="tut-scene">
          <img className="tut-guide" src={guide} alt="" width="94" height="94" />
          <div className="tut-bubble">
            <div className="tut-lines">
              {c.intro.map((line) => (
                <p key={line}>{line}</p>
              ))}
            </div>
          </div>
        </div>
        <ul className="chapter-topics" aria-label="이 챕터에서 생각해 볼 것">
          {c.topics.map((t) => (
            <li key={t}># {t}</li>
          ))}
        </ul>
        <div className="step-foot">
          <button className="btn btn-ghost" onClick={() => { finishChapterIntro(); openPanel('chapters'); }}>📚 챕터 지도</button>
          <button className="btn btn-primary" data-autofocus onClick={() => finishChapterIntro()}>
            동네 둘러보기 →
          </button>
        </div>
      </div>
    </Modal>
  );
}
