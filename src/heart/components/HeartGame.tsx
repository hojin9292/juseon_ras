import { useEffect, useMemo, useState } from 'react';
import { CityCanvas, type OverlayItem } from '../../game/CityCanvas';
import { setEndingCamera } from '../../game/gameStore';
import { GuideBubble, Toast } from '../../game/Guide';
import { useGameState } from '../../game/useGame';
import type { Tile } from '../../game/types';
import { AVATARS, RESIDENTS, THANKS } from '../residents';
import { STORIES, getStory } from '../stories';
import { getNextStory, storyTile } from '../storyEngine';
import { engineOptions, useTeacherSettings } from '../teacher';
import type { HeartSave, Reaction } from '../types';
import {
  cancelPlacing,
  draftReactions,
  openRound,
  placeAt,
  placeNearest,
  reactionsFinished,
  useHeart,
} from '../hooks/useHeartStore';
import { Diary } from './Diary';
import { EndingCard } from './Ending';
import { Gallery } from './Gallery';
import { HeartHud } from './HeartHud';
import { MOOD_ICON, MOOD_LABEL } from './steps/ReflectStep';
import { RoundModal } from './RoundModal';
import { Tutorial } from './Tutorial';

/** 주민이 서 있는 타일: 그 주민이 주인공인 사연 위치 */
function residentTile(residentId: string, save: HeartSave): Tile | null {
  const story = STORIES.find((s) => s.resident.id === residentId);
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
        {AVATARS[RESIDENTS[who]?.avatar ?? 'neighbor']}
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
  const previewUnlockId = useHeart((s) => s.previewUnlockId);
  const placing = useGameState((s) => s.placing);
  const reduced = useGameState((s) => s.reducedMotion);
  const settings = useTeacherSettings();

  const story = useMemo(() => (save ? getNextStory(save, engineOptions()) : null), [save, settings]);

  // 반응 말풍선 단계
  const reacting = !!round && round.step === 'reflect' && !round.reactionsDone;
  const reactions = useMemo(() => (reacting ? draftReactions() : []), [reacting, round?.responseId]);
  const shownReactions = useSequence(reacting, reactions.length, 1500, reduced);

  // 엔딩 연출
  const ending = panel === 'ending';
  const met = useMemo(
    () => (save ? save.completed.map((id) => getStory(id)?.resident.id).filter((x): x is string => !!x) : []),
    [save],
  );
  const shownThanks = useSequence(ending, met.length, 1200, reduced);
  const [endingCardOpen, setEndingCardOpen] = useState(false);
  useEffect(() => {
    if (!ending) {
      setEndingCardOpen(false);
      return;
    }
    setEndingCamera(true);
    if (shownThanks >= met.length) {
      const t = window.setTimeout(() => setEndingCardOpen(true), reduced ? 300 : 1800);
      return () => window.clearTimeout(t);
    }
  }, [ending, shownThanks, met.length, reduced]);

  if (!save) return null;

  const overlays: OverlayItem[] = [];
  // 이미 만난 주민들 (작은 아바타)
  save.completed.forEach((id) => {
    const s = getStory(id);
    if (!s || s.final) return;
    overlays.push({
      id: `met-${id}`,
      tile: storyTile(s, save),
      dy: 8,
      node: (
        <span className="met-avatar" aria-hidden="true">
          {AVATARS[s.resident.avatar]}
        </span>
      ),
    });
  });
  // 현재 사연 마커
  if (story && !round && !ending) {
    overlays.push({
      id: `marker-${story.id}`,
      tile: storyTile(story, save),
      dy: 10,
      node: (
        <button
          className={`story-marker ${reduced ? '' : 'pulse'}`}
          onClick={() => openRound()}
          aria-label={`${story.resident.title}의 이야기 듣기`}
        >
          <span className="mk-avatar" aria-hidden="true">
            {AVATARS[story.resident.avatar]}
          </span>
          <span className="mk-bubble" aria-hidden="true">
            💬
          </span>
        </button>
      ),
    });
  }
  // 새로 열린 사연 미리보기 마커
  if (previewUnlockId) {
    const s = getStory(previewUnlockId);
    if (s) {
      overlays.push({
        id: `preview-${s.id}`,
        tile: storyTile(s, save),
        dy: 10,
        node: (
          <span className={`story-marker preview ${reduced ? '' : 'pulse'}`} role="img" aria-label={`${s.resident.title}도 할 말이 있어요`}>
            <span className="mk-avatar" aria-hidden="true">
              {AVATARS[s.resident.avatar]}
            </span>
            <span className="mk-bubble" aria-hidden="true">
              💬
            </span>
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
        tile,
        dy: own ? -4 : -4 - i * 40,
        dx: own ? 0 : 20,
        node: <Bubble who={r.residentId} text={r.text} mood={r.mood} />,
      });
    });
  }
  // 엔딩 감사 말풍선
  if (ending) {
    met.slice(0, shownThanks).forEach((who) => {
      const tile = residentTile(who, save);
      if (!tile) return;
      overlays.push({ id: `thanks-${who}`, tile, dy: -4, node: <Bubble who={who} text={THANKS[who] ?? '고마워요.'} /> });
    });
  }

  const onTileClick = (t: Tile) => {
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
    <div className="game heart-mode">
      <HeartHud />
      <main className="map-area">
        <CityCanvas overlays={overlays} onTileClick={onTileClick} highlightId={round?.placed?.buildingId ?? null} />
        {round?.step === 'placing' && placing && (
          <div className="placing-banner" role="status">
            <span>
              🏗️ <b>{placing.label}</b> — 반짝이는 칸을 눌러 놓아 주세요.
            </span>
            <button className="btn btn-secondary small" onClick={() => placeNearest()}>
              ⌨️ 가까운 빈 자리에 놓기
            </button>
            <button className="btn btn-ghost small" onClick={() => cancelPlacing()}>
              ← 다른 응답 고르기
            </button>
          </div>
        )}
        {reacting && shownReactions >= reactions.length && (
          <div className="continue-dock">
            <button className="btn btn-primary" data-autofocus onClick={() => reactionsFinished()} autoFocus>
              반응을 다 봤어요 → 성찰 쓰기
            </button>
          </div>
        )}
        <GuideBubble />
        <Toast />
      </main>
      <RoundModal />
      {panel === 'tutorial' && <Tutorial />}
      {panel === 'diary' && <Diary />}
      {panel === 'gallery' && <Gallery />}
      {ending && endingCardOpen && <EndingCard />}
    </div>
  );
}
