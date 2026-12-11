import { useEffect, useState, type KeyboardEvent } from 'react';
import { Modal } from '../../ui/Modal';
import { GameIcon, type IconName } from '../../ui/GameIcon';
import { CHAPTER_ART } from '../chapterArt';
import { getChapter } from '../chapters';
import { openPanel, saveTrail, useHeart } from '../hooks/useHeartStore';
import { stopSpeaking } from '../speech';
import { currentChapter } from '../storyEngine';
import { checkTrailStep, TRAIL_CELLS, TRAIL_WIDTH, trailCell, trailHasStop, trailHint, trailNeighbors, trailStart, TRAILS } from '../trails';
import { ResidentPortrait } from './ResidentPortrait';
import { SaveError } from './SaveError';
import { SpeakButton } from './steps/StoryStep';
import './trail.css';

const DIRECTIONS: Record<number, string> = { [-TRAIL_WIDTH]: 'north', [TRAIL_WIDTH]: 'south', [-1]: 'west', [1]: 'east' };
const ARROWS: Record<string, number> = { ArrowUp: -TRAIL_WIDTH, ArrowDown: TRAIL_WIDTH, ArrowLeft: -1, ArrowRight: 1 };
const TERRAIN_ART: Partial<Record<keyof typeof TRAIL_CELLS, IconName>> = { S: 'signpost', G: 'destination', '#': 'shrub' };

export function TrailMission() {
  const save = useHeart((state) => state.save);
  const chapter = getChapter(save ? currentChapter(save) : undefined);
  const trail = TRAILS[chapter.id];
  const saved = save?.trailRoutes?.[chapter.id];
  const start = trailStart(trail);
  const [path, setPath] = useState(() => saved ?? [start]);
  const [notice, setNotice] = useState('');
  const [hint, setHint] = useState<number>();
  const tip = path[path.length - 1];
  const reached = trailCell(trail, tip) === 'G';
  const stored = reached && saved?.length === path.length && saved.every((index, i) => index === path[i]);
  const visited = trailHasStop(trail, path);
  const nextTiles = trailNeighbors(tip);
  useEffect(() => () => stopSpeaking(), []);

  function choose(index: number) {
    if (reached || index === tip) return;
    setHint(undefined);
    if (path.length > 1 && path[path.length - 2] === index) {
      setPath(path.slice(0, -1));
      setNotice('한 칸 되돌렸어요.');
      return;
    }
    const error = checkTrailStep(trail, path, index);
    if (error) {
      setNotice(error);
      return;
    }
    setPath([...path, index]);
    setNotice(trailCell(trail, index) === 'C' ? `${trail.checkpoint}에 들렀어요. 이제 ${trail.goal}까지 이어요!` : '');
  }

  function reset(next: number[]) {
    setPath(next);
    setHint(undefined);
    setNotice('');
  }

  function showHint() {
    const next = trailHint(trail, path);
    setHint(next);
    setNotice(next === undefined ? '길이 막혔어요. 한 칸 되돌리거나 처음부터 다른 길을 골라요.' : '발자국이 보이는 칸을 눌러 보세요.');
  }

  function moveFocus(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const delta = ARROWS[event.key];
    if (delta === undefined) return;
    event.preventDefault();
    const next = index + delta;
    if (!trailNeighbors(index).includes(next)) return;
    event.currentTarget.closest('.trail-grid')?.querySelector<HTMLButtonElement>(`[data-tile="${next}"]`)?.focus();
  }

  return (
    <Modal title={trail.title} size="lg" className="trail-modal" onClose={() => openPanel(null)}>
      <div className="trail-mission">
        <div className="trail-brief">
          <header className="trail-friend">
            <img className="trail-scene" src={CHAPTER_ART[chapter.id]} alt="" />
            <div className="trail-quote">
              <ResidentPortrait avatar={trail.avatar} />
              <p>{trail.request}</p>
              <SpeakButton text={trail.request} label="듣기" />
            </div>
          </header>
          <ul className="trail-key" aria-label="찾아갈 곳">
            <li><GameIcon name="signpost" /> 출발</li>
            <li className={visited ? 'done' : ''}><GameIcon name={trail.checkpointArt} /> {trail.checkpoint}</li>
            <li className={reached ? 'done' : ''}><GameIcon name="destination" /> {trail.goal}</li>
            <li className="hazard"><GameIcon name={trail.hazardArt} /> {trail.hazard} 피하기</li>
          </ul>
        </div>
        <div className="trail-grid" role="group" aria-label="마을 길 지도">
          {trail.rows.join('').split('').map((_, index) => {
            const cell = trailCell(trail, index)!;
            const label = cell === 'C' ? trail.checkpoint : cell === 'G' ? trail.goal : cell === 'X' ? trail.hazard : TRAIL_CELLS[cell];
            const art = hint === index ? 'footsteps' : cell === 'C' ? trail.checkpointArt : cell === 'X' ? trail.hazardArt : TERRAIN_ART[cell];
            const position = path.indexOf(index);
            const previous = position > 0 ? path[position - 1] : undefined;
            const next = position >= 0 ? path[position + 1] : undefined;
            const choice = !reached && nextTiles.includes(index) && !checkTrailStep(trail, path, index);
            return (
              <button type="button" key={index} data-tile={index} data-kind={cell}
                className={`trail-tile${position >= 0 ? ' joined' : ''}${choice ? ' choice' : ''}${tip === index ? ' tip' : ''}`}
                aria-label={`${Math.floor(index / TRAIL_WIDTH) + 1}행 ${index % TRAIL_WIDTH + 1}열 ${label}${tip === index ? ' · 지금 여기' : choice ? ' · 이을 수 있어요' : ''}`}
                aria-pressed={position >= 0} data-autofocus={index === start ? true : undefined}
                onClick={() => choose(index)} onKeyDown={(event) => moveFocus(event, index)}>
                {previous !== undefined && <span aria-hidden="true" className={`trail-link ${DIRECTIONS[previous - index]}`} />}
                {next !== undefined && <span aria-hidden="true" className={`trail-link ${DIRECTIONS[next - index]}`} />}
                <span className="trail-symbol" aria-hidden="true">{art ? <GameIcon name={art} size={46} /> : position >= 0 && <span className="trail-stone" />}</span>
              </button>
            );
          })}
        </div>
        <div className={`trail-status${reached ? ' success' : ''}`} role="status">
          {stored && <b><GameIcon name="medal" /> 길잡이 배지 획득!</b>}
          {reached ? trail.lesson : (notice || '반짝이는 옆 칸을 눌러 길을 이어요.')}
        </div>
        <SaveError />
        <footer className="trail-actions">
          {!reached && <button type="button" className="btn btn-secondary" onClick={showHint}><GameIcon name="footsteps" size={22} /> 한 칸 힌트</button>}
          {path.length > 1 && !stored && <button type="button" className="btn btn-ghost"
            onClick={() => reset(path.slice(0, -1))}>한 칸 되돌리기</button>}
          {path.length > 1 && <button type="button" className="btn btn-ghost" onClick={() => reset([start])}>
            {stored ? '다시 해보기' : '처음부터'}
          </button>}
          {reached && !stored && <button type="button" className="btn btn-primary" onClick={() => saveTrail(path)}>
            {saved ? '이 길 저장하기' : '길잡이 배지 받기'}
          </button>}
          {stored && <button type="button" className="btn btn-primary" onClick={() => openPanel(null)}>동네로 돌아가기</button>}
        </footer>
      </div>
    </Modal>
  );
}
