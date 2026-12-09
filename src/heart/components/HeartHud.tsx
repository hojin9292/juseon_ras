import { useEffect, useRef, useState } from 'react';
import { Stat } from '../../ui/Stat';
import { GameIcon } from '../../ui/GameIcon';
import { setReducedMotion } from '../../game/gameStore';
import { useGameState } from '../../game/useGame';
import { getChapter } from '../chapters';
import { chapterCompletedCount, currentChapter, expectedTotal, getWeather, isChapterDone, nextChapterId } from '../storyEngine';
import { engineOptions, useTeacherSettings } from '../teacher';
import { displayEnergy, goChapter, leaveHeart, openPanel, useHeart } from '../hooks/useHeartStore';
import { openProjects } from '../hooks/projectActions';
import { earnedStickers, STICKERS } from '../play';

/** 마음 도시 HUD: 에너지·들어 준 이야기·라운드·마음 날씨 + 일기장·갤러리 */
export function HeartHud() {
  const save = useHeart((s) => s.save);
  const energy = useHeart(displayEnergy);
  const sessionActive = useHeart((s) => s.round !== null || s.projectDraft !== null);
  const savedAt = useHeart((s) => s.savedAt);
  const fx = useHeart((s) => s.energyFx);
  const reduced = useGameState((s) => s.reducedMotion);
  const play = useTeacherSettings().roundMode === 'play';
  const [showSaved, setShowSaved] = useState(false);
  const [fxVisible, setFxVisible] = useState(false);

  useEffect(() => {
    if (!savedAt) return;
    setShowSaved(true);
    const t = window.setTimeout(() => setShowSaved(false), 1500);
    return () => window.clearTimeout(t);
  }, [savedAt]);
  useEffect(() => {
    if (!fx || fx.amount <= 0) return;
    setFxVisible(true);
    const t = window.setTimeout(() => setFxVisible(false), 1600);
    return () => window.clearTimeout(t);
  }, [fx]);

  const total = save ? expectedTotal(save, engineOptions()) : 0;
  const chapterId = save ? currentChapter(save) : '';
  const prevTotal = useRef({ chapterId, total });
  const [storyFx, setStoryFx] = useState(false);
  useEffect(() => {
    // 같은 챕터 안에서 전체 수가 늘었을 때만 (챕터 이동은 제외)
    const prev = prevTotal.current;
    const grew = prev.chapterId === chapterId && prev.total > 0 && total > prev.total;
    prevTotal.current = { chapterId, total };
    if (!grew) return;
    setStoryFx(true);
    const t = window.setTimeout(() => setStoryFx(false), 2200);
    return () => window.clearTimeout(t);
  }, [total, chapterId]);

  if (!save) return null;
  const weather = getWeather(save);
  const chapter = getChapter(currentChapter(save));
  const heard = chapterCompletedCount(save, chapter.id);
  const round = Math.min(heard + 1, total);
  const stickerCount = play ? earnedStickers(save).size : 0;
  const next = play && isChapterDone(save, chapter.id) ? nextChapterId(chapter.id) : null;
  return (
    <header className={`hud hud-heart${play ? ' play-hud' : ''}`} aria-label="마음 도시 현황">
      <div className="hud-stats">
        <button
          className="stat chapter-chip game-chapter"
          onClick={() => openPanel('chapters')}
          disabled={sessionActive}
          aria-label={`챕터 ${chapter.no} ${chapter.title} · 챕터 지도 열기`}
        >
          <GameIcon name="map" />
          <b>
            <span className="hide-sm">{chapter.no}. {chapter.title}</span>
            <span className="only-sm">동네 {chapter.no}</span>
          </b>
        </button>
        {!play && <div className="stat-wrap">
          <Stat icon={<GameIcon name="heart" />} label="마음 에너지" value={String(energy)} />
          {fxVisible && fx && (
            <span className={`energy-fx ${reduced ? '' : 'animate'}`} aria-live="polite">
              마음 에너지 +{fx.amount}
            </span>
          )}
        </div>}
        {next ? <button className="stat chapter-chip" onClick={() => goChapter(next)} disabled={sessionActive}>
          <GameIcon name="signpost" /><b>다음 동네</b>
        </button> : <div className="stat-wrap" title="고른 응답에 따라 새로운 이야기가 열리면 전체 수가 늘어나요.">
          <Stat icon={<GameIcon name="journal" />} label={play ? '만난 이웃' : '들어 준 이야기'} value={`${heard} / ${total}`} />
          {storyFx && (
            <span className={`energy-fx story-fx ${reduced ? '' : 'animate'}`} role="status">
              새 이야기 +1
            </span>
          )}
        </div>}
        {play ? (
          <button className="stat chapter-chip" onClick={() => openPanel('stickers')} disabled={sessionActive}
            aria-label={`마을 스티커 ${stickerCount}개, 전체 ${STICKERS.length}개`}>
            <GameIcon name="star" /><b>{stickerCount} / {STICKERS.length}</b>
          </button>
        ) : <Stat icon={<GameIcon name="flag" />} label="라운드" value={String(round)} />}
        {play && <button className="stat chapter-chip trail-hud" onClick={() => openPanel('trail')} disabled={sessionActive}>
          <GameIcon name={save.trailRoutes?.[chapter.id] ? 'medal' : 'signpost'} /><b>길 잇기</b>
        </button>}
        {!play && <div className="stat weather" title="도시 마음 날씨">
          <span className="sr-only">도시 마음 날씨</span>
          <span key={weather.key} className={`weather-inner ${reduced ? '' : 'fade'}`}>
            <b>{weather.label}</b>
          </span>
        </div>}
        {showSaved && (
          <span className="saved-flash" role="status">
            저장됨 ✓
          </span>
        )}
      </div>
      <div className="hud-actions">
        <button className="btn project-hud-button" onClick={() => openProjects()} disabled={sessionActive}>
          <GameIcon name="hammer" /> {play ? '동네 꾸미기' : '동네 프로젝트'}
        </button>
        <button className="btn btn-ghost" aria-label={play ? '내 기록' : '마음 일기장'} title={play ? '내 기록' : '마음 일기장'} onClick={() => openPanel('diary')} disabled={sessionActive}>
          <GameIcon name="journal" /> <span className="hide-sm">{play ? '내 기록' : '마음 일기장'}</span>
        </button>
        <button className="btn btn-ghost" aria-label="갤러리" title="갤러리" onClick={() => openPanel('gallery')} disabled={sessionActive}>
          <GameIcon name="gallery" /> <span className="hide-sm">갤러리</span>
        </button>
        <button
          className="btn btn-ghost"
          aria-pressed={reduced}
          title="애니메이션 줄이기"
          onClick={() => setReducedMotion(!reduced)}
        >
          <GameIcon name="feather" /> <span className="hide-sm" aria-hidden="true">{reduced ? '효과 줄임' : '효과'}</span>
          <span className="sr-only">움직임 줄이기 {reduced ? '켜짐' : '꺼짐'}</span>
        </button>
        <button
          className="btn btn-ghost"
          aria-label="메뉴"
          title="메뉴로 나가기"
          disabled={sessionActive}
          onClick={() => leaveHeart()}
        >
          <GameIcon name="cottage" /> <span className="hide-sm">메뉴</span>
        </button>
      </div>
    </header>
  );
}
