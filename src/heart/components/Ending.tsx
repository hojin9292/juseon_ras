import { useState } from 'react';
import { Modal } from '../../ui/Modal';
import { GameIcon } from '../../ui/GameIcon';
import { CHAPTERS, getChapter } from '../chapters';
import { getStory } from '../stories';
import { allChaptersDone, chapterRounds, findResponse, currentChapter, getWeather, isChapterOpen, nextChapterId } from '../storyEngine';
import { chapterMode, useTeacherSettings } from '../teacher';
import { earnedStickers } from '../play';
import { displayEnergy, goChapter, openPanel, restartChapter, useHeart } from '../hooks/useHeartStore';
import { openProjects } from '../hooks/projectActions';
import { ArtThumb } from './ArtThumb';
import { GallerySaveButton } from './Gallery';
import { StickerBook } from './PlayRound';
import { SaveError } from './SaveError';

function blueprintOf(storyId: string, responseId: string) {
  const story = getStory(storyId);
  return story ? findResponse(story, responseId)?.buildType : undefined;
}

/** 챕터 엔딩 화면 (감사 말풍선 연출이 끝난 뒤 표시) */
export function EndingCard() {
  const save = useHeart((s) => s.save);
  const energy = useHeart(displayEnergy);
  const play = useTeacherSettings().roundMode === 'play';
  const [confirm, setConfirm] = useState(false);
  const [showStickers, setShowStickers] = useState(false);
  if (!save) return null;
  if (showStickers) return <StickerBook onClose={() => setShowStickers(false)} />;
  const chapter = getChapter(currentChapter(save));
  const rounds = chapterRounds(save, chapter.id);
  const mine = [...rounds].reverse().find((r) => getStory(r.storyId)?.final);
  const weather = getWeather(save, chapter.id);
  const next = nextChapterId(chapter.id);
  const nextChapter = next ? getChapter(next) : null;
  const everything = allChaptersDone(save);
  const canGoNext = !!nextChapter && isChapterOpen(save, nextChapter.id, chapterMode());
  // 가장 자주 읽어 낸 감정 (정답 판정이 아닌 단순 기록 요약)
  const counts = new Map<string, number>();
  rounds.forEach((r) => { if (r.emotion) counts.set(r.emotion, (counts.get(r.emotion) ?? 0) + 1); });
  const topEmotion = [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
  return (
    <Modal title={everything ? '마음 도시가 모두 완성되었어요' : `챕터 ${chapter.no} · ${chapter.title} 완성!`} size="md" className="ending-card">
      <div className="ending">
        <p className="ending-stats">
          {chapter.outro}
          <br />
          <small>
            들어 준 이야기 <b>{rounds.length}개</b>
            {everything && <> · 열 동네에서 만난 이웃 <b>{save.rounds.length}명</b></>}
          </small>
        </p>
        {play ? (
          <button className="btn btn-secondary" onClick={() => setShowStickers(true)}><GameIcon name="star" /> 모은 스티커 {earnedStickers(save).size}개 보기</button>
        ) : <ul className="ending-chips" aria-label="여정 요약">
          <li><GameIcon name="heart" size={20} /> 마음 에너지 <b>{energy}</b></li>
          <li>동네 날씨 <b>{weather.label}</b></li>
          {topEmotion && <li>가장 자주 읽은 감정 <b>{topEmotion}</b></li>}
        </ul>}
        <ul className="ending-mosaic" aria-label="이 챕터에서 만든 마음 공간들">
          {rounds.map((r, i) => (
            <li key={`${r.storyId}-${i}`} className={r === mine ? 'mine' : ''}>
              <ArtThumb design={r.design} buildType={blueprintOf(r.storyId, r.responseId)} alt={`${getStory(r.storyId)?.resident.title ?? ''}을 위한 공간`} />
              <span>{r === mine ? '나의 공간' : getStory(r.storyId)?.resident.title}</span>
            </li>
          ))}
        </ul>
        {!play && mine?.reflection && <p className="ending-quote">“{mine.reflection}”</p>}
        {everything && (
          <ol className="ending-journey" aria-label="열 동네의 여정">
            {CHAPTERS.map((c) => (
              <li key={c.id}>{c.title}</li>
            ))}
          </ol>
        )}
        <SaveError />
        <div className="row-gap center wrap">
          {canGoNext && nextChapter && (
            <button className="btn btn-primary" data-autofocus onClick={() => goChapter(nextChapter.id)}>
              다음 챕터: {nextChapter.title} →
            </button>
          )}
          <GallerySaveButton chapter={chapter.id} secondary={canGoNext} />
          <button className="btn project-hud-button" onClick={() => openProjects()}>
            <GameIcon name="hammer" /> 동네 프로젝트 계속하기
          </button>
          <button className="btn btn-secondary" onClick={() => openPanel(null)}>
            <GameIcon name="map" /> 동네 둘러보기
          </button>
          {!confirm ? (
            <button className="btn btn-ghost" onClick={() => setConfirm(true)}>
              이 챕터 다시 하기
            </button>
          ) : (
            <span className="confirm">
              이 챕터의 이야기와 프로젝트 기록이 지워져요. 괜찮나요?
              <button className="btn btn-danger small" onClick={() => restartChapter()}>
                네, 다시 할래요
              </button>
              <button className="btn btn-ghost small" onClick={() => setConfirm(false)}>
                아니요
              </button>
            </span>
          )}
        </div>
      </div>
    </Modal>
  );
}
