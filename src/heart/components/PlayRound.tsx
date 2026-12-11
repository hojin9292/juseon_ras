import { useEffect, useState } from 'react';
import { tileAt } from '../../game/city';
import { useGameState } from '../../game/useGame';
import { Modal } from '../../ui/Modal';
import { GameIcon } from '../../ui/GameIcon';
import { BLUEPRINT_ART } from '../blueprintArt';
import { CHAPTERS } from '../chapters';
import { chooseResponse, moveRoundBuilding, saveRound, useHeart } from '../hooks/useHeartStore';
import { earnedStickers, PLAY_STORIES, playLabel, STICKERS } from '../play';
import { BLUEPRINTS } from '../projects';
import { RESIDENTS } from '../residents';
import type { Reaction, Story } from '../types';
import { stopSpeaking } from '../speech';
import { ResidentPortrait } from './ResidentPortrait';
import { SaveError } from './SaveError';
import { SpeakButton } from './steps/StoryStep';
import './play.css';

export function PlayRequest({ story }: { story: Story }) {
  const message = PLAY_STORIES[story.id]?.line ?? story.text[0];
  useEffect(() => () => stopSpeaking(), []);
  return (
    <div className="play-request">
      <div className="play-friend">
        <ResidentPortrait avatar={story.resident.avatar} />
        <p>{message}</p>
        <SpeakButton text={message} label="듣기" />
      </div>
      <fieldset className="play-choice-grid">
        <legend>무엇을 놓아 볼까요?</legend>
        {story.responses.map((item) => (
          <button key={item.id} className="play-choice" onClick={() => chooseResponse(item.id)}>
            <img src={BLUEPRINT_ART[item.buildType]} width="192" height="192" alt="" />
            <strong>{playLabel(story, item)}</strong>
          </button>
        ))}
      </fieldset>
    </div>
  );
}

export function PlayResult({ reactions }: { reactions: Reaction[] }) {
  const [index, setIndex] = useState(0);
  const placed = useHeart((state) => state.round?.placed);
  const canExport = useHeart((state) => state.storageError);
  const city = useGameState((state) => state.city);
  const reaction = reactions[index];
  const nearby = city && placed ? [[0, -1], [1, 0], [0, 1], [-1, 0]].map(([dx, dy]) => tileAt(city, placed.x + dx, placed.y + dy)) : [];
  const nearRoad = nearby.some((tile) => tile === 'road' || tile === 'bridge');
  const nearWater = nearby.includes('river');
  const place = nearRoad ? '큰길 바로 옆이에요.' : nearWater ? '물가 옆이에요.' : '큰길에서 조금 들어온 자리예요.';
  return (
    <aside className="continue-dock play-finish" aria-label="이웃의 반응">
      {reaction && <div className="play-result-reaction" aria-live="polite">
        <ResidentPortrait avatar={RESIDENTS[reaction.residentId]?.avatar ?? 'neighbor'} />
        <p><b>{RESIDENTS[reaction.residentId]?.title ?? '이웃'}</b>{reaction.text}</p>
        <SpeakButton text={reaction.text} label="듣기" />
      </div>}
      <p className="play-result-place"><GameIcon name={nearRoad ? 'signpost' : nearWater ? 'water' : 'flag'} size={21} />{place}</p>
      <SaveError />
      <div className="play-result-actions">
        {reactions.length > 1 && <button className="btn btn-ghost" onClick={() => setIndex((index + 1) % reactions.length)}>
          {index === reactions.length - 1 ? '첫 이웃 말' : '다른 이웃 말'}
        </button>}
        <button className="btn btn-secondary" onClick={moveRoundBuilding}>자리 바꾸기</button>
        {canExport && <button className="btn btn-secondary" onClick={() => saveRound('', true)}>파일로 저장</button>}
        <button className="btn btn-primary" autoFocus onClick={() => saveRound()}>완성!</button>
      </div>
    </aside>
  );
}

export function StickerBook({ onClose }: { onClose: () => void }) {
  const save = useHeart((s) => s.save);
  if (!save) return null;
  const earned = earnedStickers(save);
  return (
    <Modal title="마을 스티커" size="md" onClose={onClose}>
      <div className="sticker-book">
        <p>친구를 만나 새 시설을 만들면 스티커를 얻어요. <b>{earned.size} / {STICKERS.length}개</b></p>
        <ul className="sticker-grid">
          {STICKERS.map((type) => (
            <li key={type} className={earned.has(type) ? 'earned' : 'missing'}>
              <img src={BLUEPRINT_ART[type]} width="192" height="192" alt="" />
              <b>{BLUEPRINTS[type].name}</b>
              <span>{earned.has(type) ? '✓ 모았어요' : '아직 없어요'}</span>
            </li>
          ))}
        </ul>
        <section className="star-collection" aria-label="숨은 별 조각">
          <h3>숨은 별 {save.foundStars?.length ?? 0} / {CHAPTERS.length}개</h3>
          <ol>
            {CHAPTERS.map((chapter) => {
              const found = save.foundStars?.includes(chapter.id);
              return <li key={chapter.id} className={found ? 'found' : ''} title={chapter.title}>
                <GameIcon name="star" size={22} />
                <b>{chapter.no}</b><span className="sr-only">{chapter.title} {found ? '찾았어요' : '아직 못 찾았어요'}</span>
              </li>;
            })}
          </ol>
        </section>
        <section className="star-collection" aria-label="길잡이 배지">
          <h3>길잡이 배지 {Object.keys(save.trailRoutes ?? {}).length} / {CHAPTERS.length}개</h3>
          <ol>
            {CHAPTERS.map((chapter) => {
              const found = Boolean(save.trailRoutes?.[chapter.id]);
              return <li key={chapter.id} className={found ? 'found' : ''} title={chapter.title}>
                <GameIcon name="medal" size={22} />
                <b>{chapter.no}</b><span className="sr-only">{chapter.title} {found ? '길을 이었어요' : '이어야 할 길'}</span>
              </li>;
            })}
          </ol>
        </section>
      </div>
    </Modal>
  );
}
