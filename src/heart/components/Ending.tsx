import { useState } from 'react';
import { Modal } from '../../ui/Modal';
import { openPanel, restartPlayer, useHeart } from '../hooks/useHeartStore';
import { ArtThumb } from './ArtThumb';
import { GallerySaveButton } from './Gallery';

/** 엔딩 마지막 화면 (감사 말풍선 연출이 끝난 뒤 표시) */
export function EndingCard() {
  const save = useHeart((s) => s.save);
  const [confirm, setConfirm] = useState(false);
  if (!save) return null;
  const mine = [...save.rounds].reverse().find((r) => r.storyId === 'S08');
  const heard = save.completed.length;
  return (
    <Modal title="🌈 마음 도시가 완성되었어요" size="md" className="ending-card">
      <div className="ending">
        <p className="ending-stats">
          당신이 들어 준 이야기 <b>{heard}개</b>, 만든 마음 공간 <b>{save.rounds.length}곳</b>
        </p>
        {mine && (
          <figure>
            <ArtThumb design={mine.design} alt="나의 마음 공간" large />
            <figcaption>“{mine.reflection}”</figcaption>
          </figure>
        )}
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
