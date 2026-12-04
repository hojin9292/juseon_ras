import { CHAPTERS } from '../chapters';
import { getStory } from '../stories';
import type { HeartSave } from '../types';

export type ChapterFilter = 'all' | string;

/** 일기장·갤러리에서 챕터별로 나눠 보기 (기록이 있는 챕터만) */
export function ChapterTabs({ save, value, onChange }: { save: HeartSave; value: ChapterFilter; onChange: (v: ChapterFilter) => void }) {
  const has = new Set(save.rounds.map((r) => getStory(r.storyId)?.chapter));
  const chapters = CHAPTERS.filter((c) => has.has(c.id));
  if (chapters.length < 2) return null;
  return (
    <div className="chapter-tabs" role="tablist" aria-label="챕터별 보기">
      {chapters.map((c) => (
        <button key={c.id} role="tab" aria-selected={value === c.id} className="chapter-tab" onClick={() => onChange(c.id)}>
          {c.icon} {c.no}. {c.title}
        </button>
      ))}
      <button role="tab" aria-selected={value === 'all'} className="chapter-tab" onClick={() => onChange('all')}>
        📚 전체
      </button>
    </div>
  );
}

export function inFilter(storyId: string, filter: ChapterFilter): boolean {
  return filter === 'all' || getStory(storyId)?.chapter === filter;
}
