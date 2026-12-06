import cityCover from './assets/ui/menu-cover.webp';
import { gameStore, setReducedMotion } from './game/gameStore';
import { useGameState } from './game/useGame';
import { CHAPTER_ART } from './heart/chapterArt';
import { CHAPTERS } from './heart/chapters';
import { GameIcon } from './ui/GameIcon';
import './menu.css';

export function MainMenu() {
  const reduced = useGameState((s) => s.reducedMotion);
  const start = () => gameStore.set({ screen: 'heart-start' });

  return (
    <div className="menu-screen">
      <div className="menu-shell">
        <header className="menu-header">
          <div className="menu-brand">
            <GameIcon name="cottage" size={38} />
            <span>마음 도시</span>
          </div>
          <div className="menu-settings">
            <button className="btn menu-teacher" onClick={() => gameStore.set({ screen: 'teacher' })}>
              교사 모드 <span aria-hidden="true">↗</span>
            </button>
            <label className="toggle menu-motion">
              <input type="checkbox" checked={reduced} onChange={(e) => setReducedMotion(e.target.checked)} />
              <span>움직임 줄이기</span>
            </label>
          </div>
        </header>

        <main className="menu-main">
          <section className="menu-hero" aria-labelledby="menu-title">
            <img className="menu-hero-art" src={cityCover} alt="" width="1296" height="1024" />
            <div className="menu-hero-copy">
              <h1 id="menu-title">친구와 함께<br />마을을 꾸며요</h1>
              <p>열 동네에서 벽화를 그리고 이웃이 편히 갈 수 있는 길을 이어요.</p>
              <button className="btn btn-primary menu-start" onClick={start}>
                마음 도시 시작하기 <span aria-hidden="true">→</span>
              </button>
            </div>
          </section>

          <section className="menu-modes" aria-labelledby="chapter-title">
            <h2 id="chapter-title">여행할 동네 10곳</h2>
            <ol className="chapter-cards">
              {CHAPTERS.map((c) => (
                <li key={c.id} className={`chapter-card theme-${c.id}`}>
                  <img className="chapter-card-art" src={CHAPTER_ART[c.id]} alt="" width="600" height="400" decoding="async" loading="lazy" />
                  <div className="chapter-card-copy">
                    <span className="chapter-no">챕터 {c.no} · {c.season}</span>
                    <strong>{c.title}</strong>
                    <span className="chapter-summary">{c.summary}</span>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </main>
      </div>
    </div>
  );
}
