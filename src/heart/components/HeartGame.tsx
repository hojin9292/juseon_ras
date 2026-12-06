import { useEffect, useMemo, useState } from 'react';
import { CityCanvas, type OverlayItem } from '../../game/CityCanvas';
import { setEndingCamera } from '../../game/gameStore';
import { GuideBubble, Toast } from '../../game/Guide';
import { useGameState } from '../../game/useGame';
import type { Tile } from '../../game/types';
import type { SceneCharacter } from '../../game/three/cityScene.js';
import { RESIDENTS, THANKS } from '../residents';
import { ResidentPortrait } from './ResidentPortrait';
import { STORIES, getStory } from '../stories';
import { currentChapter, getNextStory, storyTile } from '../storyEngine';
import { getChapter } from '../chapters';
import { engineOptions, useTeacherSettings } from '../teacher';
import type { HeartSave, Reaction } from '../types';
import { selectProjectTile } from '../hooks/projectActions';
import {
  cancelPlacing,
  collectChapterStar,
  draftReactions,
  openPanel,
  openRound,
  placeAt,
  placeNearest,
  reactionsFinished,
  saveRound,
  useHeart,
} from '../hooks/useHeartStore';
import { ChapterIntro, ChapterMap } from './ChapterMap';
import { Diary } from './Diary';
import { EndingCard } from './Ending';
import { Gallery } from './Gallery';
import { HeartHud } from './HeartHud';
import { ProjectPlacement, ProjectsPanel, ProjectStudio } from './Projects';
import { StickerBook } from './PlayRound';
import { SaveError } from './SaveError';
import { MOOD_ICON, MOOD_LABEL } from './steps/ReflectStep';
import { RoundModal } from './RoundModal';
import { Tutorial } from './Tutorial';

/** 주민이 서 있는 타일: 지금 챕터에서 그 주민이 주인공인 사연 위치 */
function residentTile(residentId: string, save: HeartSave): Tile | null {
  const chapter = currentChapter(save);
  const story = STORIES.find((s) => s.chapter === chapter && s.resident.id === residentId);
  return story ? storyTile(story, save) : null;
}

/** 순서대로 하나씩 보여 주기 */
function useSequence(active: boolean, total: number, interval: number, instant: boolean): number {
  const [n, setN] = useState(0);
  useEffect(() => {
    setN(active ? (instant ? total : Math.min(1, total)) : 0);
  }, [active, total, instant]);
  useEffect(() => {
    if (!active || n >= total) return;
    const t = window.setTimeout(() => setN((x) => x + 1), interval);
    return () => window.clearTimeout(t);
  }, [active, n, total, interval]);
  return n;
}

function Bubble({ who, text, mood }: { who: string; text: string; mood?: Reaction['mood'] }) {
  return (
    <div className={`bubble ${mood ? `mood-${mood}` : 'mood-thanks'}`} role="status">
      <span className="bubble-avatar" aria-hidden="true">
        <ResidentPortrait avatar={RESIDENTS[who]?.avatar ?? 'neighbor'} />
      </span>
      <span className="bubble-text">{text}</span>
      {mood && (
        <span className="bubble-mood" title={MOOD_LABEL[mood]}>
          {MOOD_ICON[mood]}
          <span className="sr-only">{MOOD_LABEL[mood]}</span>
        </span>
      )}
    </div>
  );
}

export function HeartGame() {
  const save = useHeart((s) => s.save);
  const round = useHeart((s) => s.round);
  const panel = useHeart((s) => s.panel);
  const projectActive = useHeart((s) => s.projectDraft !== null);
  const previewUnlockId = useHeart((s) => s.previewUnlockId);
  const placing = useGameState((s) => s.placing);
  const reduced = useGameState((s) => s.reducedMotion);
  const settings = useTeacherSettings();
  const play = settings.roundMode === 'play';
  const storageError = useHeart((s) => s.storageError);

  const story = useMemo(() => (save ? getNextStory(save, engineOptions()) : null), [save, settings]);

  // 반응 말풍선 단계
  const reacting = !!round && round.step === 'reflect' && !round.reactionsDone;
  const reactions = useMemo(() => {
    if (!reacting) return [];
    const all = draftReactions();
    return round?.play ? all.slice(0, 1) : all;
  }, [reacting, round?.play, round?.responseId]);
  const shownReactions = useSequence(reacting, reactions.length, 1500, reduced);

  // 엔딩 연출
  const ending = panel === 'ending';
  const met = useMemo(() => {
    if (!save) return [];
    const chapter = currentChapter(save);
    return save.completed
      .map((id) => getStory(id))
      .filter((s) => s?.chapter === chapter)
      .map((s) => s!.resident.id);
  }, [save]);
  const shownThanks = useSequence(ending, met.length, 1200, reduced || play);
  const [endingCardOpen, setEndingCardOpen] = useState(false);
  useEffect(() => {
    if (!ending) {
      setEndingCardOpen(false);
      return;
    }
    setEndingCamera(true);
    if (play || shownThanks >= met.length) {
      const t = window.setTimeout(() => setEndingCardOpen(true), reduced || play ? 300 : 1800);
      return () => window.clearTimeout(t);
    }
  }, [ending, shownThanks, met.length, reduced, play]);

  if (!save) return null;

  const overlays: OverlayItem[] = [];
  const characters = new Map<string, SceneCharacter>();
  // 이미 만난 주민들 (작은 아바타)
  const chapterId = currentChapter(save);
  save.completed.forEach((id) => {
    const s = getStory(id);
    if (!s || s.final || s.chapter !== chapterId) return;
    characters.set(s.resident.avatar, { id: s.resident.avatar, tile: storyTile(s, save) });
    overlays.push({
      id: `met-${id}`,
      characterId: s.resident.avatar,
      tile: storyTile(s, save),
      dy: 8,
      node: (
        <span className="met-avatar" aria-hidden="true">
          <ResidentPortrait avatar={s.resident.avatar} />
        </span>
      ),
    });
  });
  // 현재 주민은 대화 중에도 같은 자리에 남는다.
  if (story && !ending) characters.set(story.resident.avatar, {
    id: story.resident.avatar, tile: storyTile(story, save), active: !round && !projectActive,
  });
  if (play && !round && !panel && !projectActive && !save.foundStars?.includes(chapterId)) {
    overlays.push({
      id: 'chapter-star', tile: getChapter(chapterId).star, dy: 0,
      node: <button type="button" className="chapter-star" aria-label="숨은 별 조각 줍기" onClick={collectChapterStar}>✦</button>,
    });
  }
  if (story && !round && !ending && !projectActive) {
    overlays.push({
      id: `marker-${story.id}`,
      characterId: story.resident.avatar,
      tile: storyTile(story, save),
      dy: 10,
      node: (
        <button
          className={`story-marker ${reduced ? '' : 'pulse'}`}
          onClick={() => openRound()}
          aria-label={`${story.resident.title}의 이야기 듣기`}
        >
          <span className="mk-avatar" aria-hidden="true">
            <ResidentPortrait avatar={story.resident.avatar} />
          </span>
          <span className="mk-name">{story.resident.title}</span>
        </button>
      ),
    });
  }
  // 새로 열린 사연 미리보기 마커
  if (previewUnlockId) {
    const s = getStory(previewUnlockId);
    if (s) {
      characters.set(s.resident.avatar, { id: s.resident.avatar, tile: storyTile(s, save) });
      overlays.push({
        id: `preview-${s.id}`,
        characterId: s.resident.avatar,
        tile: storyTile(s, save),
        dy: 10,
        node: (
          <span className={`story-marker preview ${reduced ? '' : 'pulse'}`} role="img" aria-label={`${s.resident.title}도 할 말이 있어요`}>
            <span className="mk-avatar" aria-hidden="true">
              <ResidentPortrait avatar={s.resident.avatar} />
            </span>
            <span className="mk-name">{s.resident.title}</span>
          </span>
        ),
      });
    }
  }
  // 반응 말풍선
  if (reacting && round?.placed) {
    reactions.slice(0, shownReactions).forEach((r, i) => {
      const tile = residentTile(r.residentId, save) ?? { x: round.placed!.x, y: round.placed!.y };
      const own = residentTile(r.residentId, save) !== null;
      overlays.push({
        id: `react-${i}`,
        characterId: own ? RESIDENTS[r.residentId]?.avatar : undefined,
        tile,
        dy: own ? -4 : -4 - i * 40,
        dx: own ? 0 : 20,
        node: <Bubble who={r.residentId} text={r.text} mood={r.mood} />,
      });
    });
  }
  // 엔딩 감사 말풍선
  if (ending) {
    met.slice(0, play ? Math.min(shownThanks, 2) : shownThanks).forEach((who) => {
      const tile = residentTile(who, save);
      if (!tile) return;
      overlays.push({ id: `thanks-${who}`, characterId: RESIDENTS[who]?.avatar, tile, dy: -4, node: <Bubble who={who} text={THANKS[who] ?? '고마워요.'} /> });
    });
  }

  const onTileClick = (t: Tile) => {
    if (projectActive) {
      selectProjectTile(t);
      return;
    }
    if (round?.step === 'placing') {
      placeAt(t);
      return;
    }
    if (story && !round && !ending) {
      const st = storyTile(story, save);
      if (st.x === t.x && st.y === t.y) openRound();
    }
  };

  return (
    <div className={`game heart-mode theme-${chapterId}`}>
      <HeartHud />
      <main className="map-area">
        <CityCanvas overlays={overlays} characters={[...characters.values()]} onTileClick={onTileClick}
          highlightId={round?.placed?.buildingId ?? null} keyboardNavigation={projectActive || round?.step === 'placing'} />
        {projectActive && <ProjectPlacement />}
        {round?.step === 'placing' && placing && (
          <div className="placing-banner" role="status">
            <span>
              🏗️ <b>{placing.label}</b> — 반짝이는 칸을 눌러 놓아 주세요.
            </span>
            <button className="btn btn-secondary small" onClick={() => placeNearest()}>
              {round.play ? '가까운 빈 자리에 놓기' : '⌨️ 가까운 빈 자리에 놓기'}
            </button>
            <button className="btn btn-ghost small" onClick={() => cancelPlacing()}>
              {round.play ? '← 다시 고르기' : '← 다른 응답 고르기'}
            </button>
          </div>
        )}
        {reacting && round?.play && (
          <div className="continue-dock play-finish">
            <SaveError />
            {storageError && <button className="btn btn-secondary" onClick={() => saveRound('', true)}>파일로 저장</button>}
            <button className="btn btn-primary" autoFocus onClick={() => saveRound()}>🎉 완성!</button>
          </div>
        )}
        {reacting && !round?.play && shownReactions >= reactions.length && (
          <div className="continue-dock">
            <button className="btn btn-primary" data-autofocus onClick={() => reactionsFinished()} autoFocus>
              반응을 다 봤어요 → 성찰 쓰기
            </button>
          </div>
        )}
        {!panel && !projectActive && (!round || round.step === 'placing' || previewUnlockId) && <GuideBubble />}
        <Toast />
      </main>
      <RoundModal />
      {panel === 'tutorial' && <Tutorial />}
      {panel === 'diary' && <Diary />}
      {panel === 'gallery' && <Gallery />}
      {panel === 'stickers' && <StickerBook onClose={() => openPanel(null)} />}
      {panel === 'chapters' && <ChapterMap />}
      {panel === 'chapter-intro' && <ChapterIntro />}
      {panel === 'projects' && <ProjectsPanel />}
      {projectActive && <ProjectStudio />}
      {ending && endingCardOpen && <EndingCard />}
    </div>
  );
}
