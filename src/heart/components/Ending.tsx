import { useState } from 'react';
import { Modal } from '../../ui/Modal';
import { getStory } from '../stories';
import { getWeather } from '../storyEngine';
import { displayEnergy, openPanel, restartPlayer, useHeart } from '../hooks/useHeartStore';
import { ArtThumb } from './ArtThumb';
import { GallerySaveButton } from './Gallery';

/** 엔딩 마지막 화면 (감사 말풍선 연출이 끝난 뒤 표시) */
export function EndingCard() {
  const save = useHeart((s) => s.save);
  const energy = useHeart(displayEnergy);
  const [confirm, setConfirm] = useState(false);
  if (!save) return null;
  const mine = [...save.rounds].reverse().find((r) => r.storyId === 'S08');
  const heard = save.completed.length;
  const weather = getWeather(save);
  // 가장 자주 읽어 낸 감정 (정답 판정이 아닌 단순 기록 요약)
  const counts = new Map<string, number>();
  save.rounds.forEach((r) => counts.set(r.emotion, (counts.get(r.emotion) ?? 0) + 1));
  const topEmotion = [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
  return (
    <Modal title="🌈 마음 도시가 완성되었어요" size="md" className="ending-card">
      <div className="ending">
        <p className="ending-stats">
          당신이 들어 준 이야기 <b>{heard}개</b>, 만든 마음 공간 <b>{save.rounds.length}곳</b>
        </p>
        <ul className="ending-chips" aria-label="여정 요약">
          <li>💗 마음 에너지 <b>{energy}</b></li>
          <li>{weather.icon} 도시 날씨 <b>{weather.label}</b></li>
          {topEmotion && <li>🔎 가장 자주 읽은 감정 <b>{topEmotion}</b></li>}
        </ul>
        <ul className="ending-mosaic" aria-label="내가 만든 마음 공간들">
          {save.rounds.map((r, i) => (
            <li key={`${r.storyId}-${i}`} className={r === mine ? 'mine' : ''}>
              <ArtThumb design={r.design} alt={`${getStory(r.storyId)?.resident.title ?? ''}을 위한 공간`} />
              <span>{r === mine ? '나의 공간' : getStory(r.storyId)?.resident.title}</span>
            </li>
          ))}
        </ul>
        {mine && <p className="ending-quote">“{mine.reflection}”</p>}
        <div className="row-gap center wrap">
          <GallerySaveButton />
          <button className="btn btn-secondary" onClick={() => openPanel(null)}>
            🏙️ 도시 둘러보기
          </button>
          {!confirm ? (
            <button className="btn btn-ghost" onClick={() => setConfirm(true)}>
              🔄 처음부터 다시
            </button>
          ) : (
            <span className="confirm">
              기록이 모두 지워져요. 괜찮나요?
              <button className="btn btn-danger small" onClick={() => restartPlayer()}>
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
