import cityCover from './assets/city-cover.webp';
import { gameStore, setReducedMotion } from './game/gameStore';
import { useGameState } from './game/useGame';
import { CHAPTER_ART } from './heart/chapterArt';
import { CHAPTERS } from './heart/chapters';
import './menu.css';

export function MainMenu() {
  const reduced = useGameState((s) => s.reducedMotion);
  const start = () => gameStore.set({ screen: 'heart-start' });

  return (
    <div className="menu-screen">
      <div className="menu-shell">
        <header className="menu-header">
          <div className="menu-brand">
            <img src={`${import.meta.env.BASE_URL}city-icon.png`} alt="" width="36" height="36" />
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
            <img className="menu-hero-art" src={cityCover} alt="" width="1740" height="580" fetchPriority="high" />
            <div className="menu-hero-copy">
              <h1 id="menu-title">이웃의 마음을 듣고<br />공간으로 답하는 도시</h1>
              <p>이웃의 이야기를 듣고, 동네 프로젝트와 자유 설계로 나만의 도시를 만들어 보세요.</p>
              <button className="btn btn-primary menu-start" onClick={start}>
                마음 도시 시작하기 <span aria-hidden="true">→</span>
              </button>
            </div>
          </section>

          <section className="menu-modes" aria-labelledby="chapter-title">
            <h2 id="chapter-title">네 개의 챕터</h2>
            <ol className="chapter-cards">
              {CHAPTERS.map((c) => (
                <li key={c.id} className={`chapter-card theme-${c.id}`}>
                  <img className="chapter-card-art" src={CHAPTER_ART[c.id]} alt="" width="600" height="400" decoding="async" />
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
