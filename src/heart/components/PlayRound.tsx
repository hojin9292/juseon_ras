import { useEffect, useRef, useState } from 'react';
import { Modal } from '../../ui/Modal';
import { PALETTES, renderBase, type Composition, type Colors } from '../artStudio';
import { BLUEPRINT_ART } from '../blueprintArt';
import { chooseResponse, useHeart } from '../hooks/useHeartStore';
import { earnedStickers, PLAY_STORIES, playLabel, STICKERS } from '../play';
import { BLUEPRINTS, type BlueprintId } from '../projects';
import type { RoundDesign, Story } from '../types';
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

const LOOKS: { name: string; colors: Colors; composition: Composition }[] = [
  { name: '초록 물결', colors: PALETTES[0].colors, composition: { motif: 'contours', seed: 47, density: 2 } },
  { name: '노을 마을', colors: PALETTES[1].colors, composition: { motif: 'print', seed: 109, density: 3 } },
  { name: '별빛 타일', colors: PALETTES[2].colors, composition: { motif: 'tiles', seed: 21, density: 2 } },
];

function LookPreview({ look }: { look: (typeof LOOKS)[number] }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => { if (ref.current) renderBase(ref.current, look.colors, look.composition); }, [look]);
  return <canvas ref={ref} width="180" height="110" aria-hidden="true" />;
}

export function PlayDecorate({ blueprint, onDone }: { blueprint: BlueprintId; onDone: (design: RoundDesign) => void }) {
  const [selected, setSelected] = useState(0);
  function finish() {
    const look = LOOKS[selected];
    const canvas = document.createElement('canvas');
    canvas.width = 480;
    canvas.height = 300;
    renderBase(canvas, look.colors, look.composition);
    onDone({ palette: look.colors, pattern: `studio:play:${selected}`, dataUrl: canvas.toDataURL('image/webp', .8) });
  }
  return (
    <div className="play-decorate">
      <img className="play-decorate-object" src={BLUEPRINT_ART[blueprint]} width="192" height="192" alt={BLUEPRINTS[blueprint].name} />
      <fieldset className="play-choice-grid">
        <legend>마음에 드는 무늬를 골라요</legend>
        {LOOKS.map((look, i) => (
          <button key={look.name} className="play-choice play-look" aria-pressed={selected === i} onClick={() => setSelected(i)}>
            <LookPreview look={look} />
            <strong>{look.name}</strong>
          </button>
        ))}
      </fieldset>
      <div className="play-footer">
        <button className="btn btn-ghost" onClick={() => onDone({ palette: [], pattern: '', dataUrl: '' })}>그대로 둘래요</button>
        <button className="btn btn-primary" onClick={finish}>이 무늬로 꾸미기</button>
      </div>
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
      </div>
    </Modal>
  );
}
