import { useState } from 'react';
import { Modal } from '../../ui/Modal';
import { artworks, downloadGalleryPng } from '../gallery';
import { openPanel, useHeart } from '../hooks/useHeartStore';
import { ArtThumb } from './ArtThumb';
import { ChapterTabs, type ChapterFilter } from './ChapterTabs';
import { currentChapter } from '../storyEngine';

export function GallerySaveButton({ chapter, secondary }: { chapter?: string; secondary?: boolean }) {
  const save = useHeart((s) => s.save);
  const [busy, setBusy] = useState(false);
  if (!save) return null;
  return (
    <button
      className={`btn ${secondary ? 'btn-secondary' : 'btn-primary'}`}
      disabled={busy || artworks(save, chapter).length === 0}
      onClick={async () => {
        setBusy(true);
        try {
          await downloadGalleryPng(save, chapter);
        } finally {
          setBusy(false);
        }
      }}
    >
      {busy ? '만드는 중…' : '🖼️ 갤러리 이미지로 저장'}
    </button>
  );
}

/** 🖼️ 갤러리 */
export function Gallery() {
  const save = useHeart((s) => s.save);
  const [filter, setFilter] = useState<ChapterFilter>(() => (save ? currentChapter(save) : 'all'));
  if (!save) return null;
  const chapter = filter === 'all' ? undefined : filter;
  const works = artworks(save, chapter);
  return (
    <Modal title="🖼️ 나의 갤러리" size="xl" onClose={() => openPanel(null)}>
      <div className="gallery">
        <ChapterTabs save={save} value={filter} onChange={setFilter} />
        {works.length === 0 && <p className="hint">아직 작품이 없어요.</p>}
        <div className="gallery-grid">
          {works.map((w) => (
            <figure key={w.index} className="gallery-item">
              <ArtThumb design={w.round.design} alt={`${w.residentTitle}에게 만든 작품`} large />
              <figcaption>
                <b>{w.residentTitle}</b>
                <span>{w.responseLabel}</span>
                {w.round.design.reason && <em>🎨 {w.round.design.reason}</em>}
              </figcaption>
            </figure>
          ))}
        </div>
        <div className="step-foot">
          <span className="hint">수업 정리 시간에 이미지를 공유해 보세요. (서버에 올라가지 않아요)</span>
          <GallerySaveButton chapter={chapter} />
        </div>
      </div>
    </Modal>
  );
}
