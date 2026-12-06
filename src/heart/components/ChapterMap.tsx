import { HojinMessage } from '../../game/Guide';
import { Modal } from '../../ui/Modal';
import { GameIcon } from '../../ui/GameIcon';
import { CHAPTER_ART } from '../chapterArt';
import { CHAPTERS, getChapter } from '../chapters';
import { districtProjects, projectBuilds } from '../projects';
import { loadAllCities } from '../save';
import { chapterCompletedCount, currentChapter, isChapterDone, isChapterOpen } from '../storyEngine';
import { chapterStories } from '../stories';
import { useTeacherSettings } from '../teacher';
import { finishChapterIntro, goChapter, openPanel, useHeart } from '../hooks/useHeartStore';
import { SaveError } from './SaveError';

/** 📚 챕터 지도: 네 동네의 진행 상태와 이동 */
export function ChapterMap() {
  const save = useHeart((s) => s.save);
  const settings = useTeacherSettings();
  if (!save) return null;
  const current = currentChapter(save);
  const cities = loadAllCities(save.playerCode);
  return (
    <Modal title="챕터 지도" size="lg" onClose={() => openPanel(null)}>
      <div className="chapter-map">
        <SaveError />
        <p className="hint">동네마다 다른 이웃과 이야기가 기다리고 있어요. 챕터를 바꿔도 기록은 그대로 남아요.</p>
        <ol className="chapter-list">
          {CHAPTERS.map((c) => {
            const done = isChapterDone(save, c.id);
            const open = isChapterOpen(save, c.id, settings.chapterMode);
            const here = c.id === current;
            const heard = chapterCompletedCount(save, c.id);
            const all = chapterStories(c.id);
            const base = all.filter((s) => !s.locked).length;
            const city = cities[c.id];
            const projects = districtProjects(c.id);
            const completeProjects = city ? projects.filter((project) => projectBuilds(city, project).every(Boolean)).length : 0;
            return (
              <li key={c.id} className={`chapter-item theme-${c.id} ${here ? 'here' : ''} ${open ? '' : 'locked'}`}>
                <img className="chapter-item-art" src={CHAPTER_ART[c.id]} alt="" width="90" height="90" decoding="async" />
                <div className="chapter-item-copy">
                  <span className="chapter-item-no">챕터 {c.no} · {c.season}</span>
                  <strong>{c.title}</strong>
                  <span className="chapter-item-summary">{c.summary}</span>
                  <span className="chapter-item-state">
                    {done ? '이야기 완료' : !open ? '앞 챕터를 마치면 열려요' : heard > 0 ? `이야기 ${heard}개 들음` : `이야기 ${base}~${all.length}개`}
                    {open && <> · 프로젝트 {completeProjects}/{projects.length}</>}
                    {settings.roundMode === 'play' && save.trailRoutes?.[c.id] && <> · <GameIcon name="medal" size={18} /> 길잡이</>}
                  </span>
                </div>
                {here ? (
                  <button className="btn btn-secondary" onClick={() => openPanel(null)}>지금 여기 ✓</button>
                ) : (
                  <button className="btn btn-primary" disabled={!open} onClick={() => goChapter(c.id)}>
                    {!open ? '잠김' : done ? '다시 둘러보기' : heard > 0 ? '이어하기 →' : '떠나기 →'}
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
  const play = useTeacherSettings().roundMode === 'play';
  if (!save) return null;
  const c = getChapter(currentChapter(save));
  return (
    <Modal title={`챕터 ${c.no} · ${c.title}`} size="md" className={`chapter-intro theme-${c.id}`}>
      <div className="tutorial">
        <div className="chapter-intro-banner">
          <img src={CHAPTER_ART[c.id]} alt="" width="600" height="400" />
          <b>{c.season}</b>
        </div>
        <HojinMessage pose="reading">
          <div className="tut-lines">
            {(play ? c.intro.slice(0, 1) : c.intro).map((line) => (
              <p key={line}>{line}</p>
            ))}
          </div>
        </HojinMessage>
        {!play && <ul className="chapter-topics" aria-label="이 챕터에서 생각해 볼 것">
          {c.topics.map((t) => (
            <li key={t}># {t}</li>
          ))}
        </ul>}
        <SaveError />
        <div className="step-foot">
          <button className="btn btn-ghost" onClick={() => { if (finishChapterIntro()) openPanel('chapters'); }}><GameIcon name="map" /> 챕터 지도</button>
          <button className="btn btn-primary" data-autofocus onClick={() => finishChapterIntro()}>
            동네 둘러보기 →
          </button>
        </div>
      </div>
    </Modal>
  );
}
