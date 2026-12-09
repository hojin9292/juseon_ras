import { useState } from 'react';
import { Modal } from '../../ui/Modal';
import { GameIcon } from '../../ui/GameIcon';
import { artworks, downloadGalleryPng, type Artwork } from '../gallery';
import { openPanel, useHeart } from '../hooks/useHeartStore';
import { ArtThumb } from './ArtThumb';
import { ChapterTabs, type ChapterFilter } from './ChapterTabs';
import { currentChapter } from '../storyEngine';

export function GallerySaveButton({ chapter, secondary, works, page }: {
  chapter?: string;
  secondary?: boolean;
  works?: Artwork[];
  page?: number;
}) {
  const save = useHeart((s) => s.save);
  const [busy, setBusy] = useState(false);
  if (!save) return null;
  return (
    <button
      className={`btn ${secondary ? 'btn-secondary' : 'btn-primary'}`}
      disabled={busy || (works ?? artworks(save, chapter)).length === 0}
      onClick={async () => {
        setBusy(true);
        try {
          await downloadGalleryPng(save, chapter, works, page);
        } finally {
          setBusy(false);
        }
      }}
    >
      <GameIcon name="gallery" /> {busy ? '만드는 중…' : page ? '이 페이지 이미지로 저장' : '갤러리 이미지로 저장'}
    </button>
  );
}

/** 🖼️ 갤러리 */
export function Gallery() {
  const save = useHeart((s) => s.save);
  const [filter, setFilter] = useState<ChapterFilter>(() => (save ? currentChapter(save) : 'all'));
  const [page, setPage] = useState(1);
  if (!save) return null;
  const chapter = filter === 'all' ? undefined : filter;
  const works = artworks(save, chapter);
  const perPage = 12;
  const pages = Math.ceil(works.length / perPage);
  const visible = works.slice((page - 1) * perPage, page * perPage);
  return (
    <Modal title="나의 갤러리" size="xl" onClose={() => openPanel(null)}>
      <div className="gallery">
        <ChapterTabs save={save} value={filter} onChange={(value) => { setFilter(value); setPage(1); }} />
        {works.length === 0 && <p className="hint">아직 작품이 없어요.</p>}
        <div className="gallery-grid">
          {visible.map((w) => (
            <figure key={w.key} className="gallery-item">
              <ArtThumb design={w.design} buildType={w.buildType} alt={`${w.residentTitle} · ${w.responseLabel}`} large />
              <figcaption>
                <b>{w.residentTitle}</b>
                <span>{w.responseLabel}</span>
                {w.design.reason && <em>{w.design.reason}</em>}
              </figcaption>
            </figure>
          ))}
        </div>
        {pages > 1 && (
          <nav className="row-gap center" aria-label="갤러리 페이지">
            <button className="btn btn-secondary" disabled={page === 1} onClick={() => setPage(page - 1)}>이전</button>
            <span role="status">{page} / {pages}</span>
            <button className="btn btn-secondary" disabled={page === pages} onClick={() => setPage(page + 1)}>다음</button>
          </nav>
        )}
        <div className="step-foot">
          <span className="hint">수업 정리 시간에 이미지를 공유해 보세요. (서버에 올라가지 않아요)</span>
          <GallerySaveButton chapter={chapter} works={visible} page={pages > 1 ? page : undefined} />
        </div>
      </div>
    </Modal>
  );
}
