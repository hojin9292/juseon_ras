import { useEffect } from 'react';
import { Modal } from '../../ui/Modal';
import { BLUEPRINT_ART } from '../blueprintArt';
import { CHAPTERS } from '../chapters';
import { chooseResponse, useHeart } from '../hooks/useHeartStore';
import { earnedStickers, PLAY_STORIES, playLabel, STICKERS } from '../play';
import { BLUEPRINTS } from '../projects';
import type { Story } from '../types';
import { ResidentPortrait } from './ResidentPortrait';
import { SpeakButton } from './steps/StoryStep';
import './play.css';

export function PlayRequest({ story }: { story: Story }) {
  const message = PLAY_STORIES[story.id]?.line ?? story.text[0];
  useEffect(() => () => window.speechSynthesis?.cancel(), []);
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
                <span aria-hidden="true">{found ? '★' : '☆'}</span>
                <b>{chapter.no}</b><span className="sr-only">{chapter.title} {found ? '찾았어요' : '아직 못 찾았어요'}</span>
              </li>;
            })}
          </ol>
        </section>
      </div>
    </Modal>
  );
}
