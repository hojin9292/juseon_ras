import riverDistrict from './assets/river-district.webp';
import heartGarden from './assets/heart-garden.webp';
import { gameStore, hasEconomySave, loadEconomyCity, setReducedMotion } from './game/gameStore';
import { useGameState } from './game/useGame';
import './menu.css';

export function MainMenu() {
  const reduced = useGameState((s) => s.reducedMotion);
  const hasSave = hasEconomySave();

  const startEconomy = () => {
    gameStore.set({
      mode: 'economy',
      city: loadEconomyCity(),
      running: true,
      screen: 'game',
      tool: null,
      guide: hasSave ? null : '아래 건설 도구로 서울 강변 도시를 키워 보세요!',
    });
  };

  return (
    <div className="menu-screen">
      <div className="menu-shell">
        <header className="menu-header">
          <div className="menu-brand">
            <img src={`${import.meta.env.BASE_URL}city-icon.png`} alt="" width="36" height="36" />
            <span>서울 도시 빌더</span>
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
            <img className="menu-hero-art" src={riverDistrict} alt="" width="1248" height="832" fetchPriority="high" />
            <div className="menu-hero-copy">
              <h1 id="menu-title">한강에서 시작하는<br />나만의 도시</h1>
              <p>강변에 새 동네를 만들고,<br />{' '}그곳에 사는 주민들의 이야기를 만나 보세요.</p>
            </div>
          </section>

          <section className="menu-modes" aria-labelledby="mode-title">
            <h2 id="mode-title">어떤 도시를 만들어 볼까요?</h2>
            <div className="mode-buttons">
              <button className="mode-btn mode-economy" onClick={startEconomy}>
                <img className="mode-art" src={riverDistrict} alt="" />
                <span className="mode-copy">
                  <strong>도시 경영</strong>
                  <span className="mode-description">건물을 짓고 인구와 자원을 관리해요.</span>
                  <span className="mode-action">{hasSave ? '이어하기' : '시작하기'} <span aria-hidden="true">→</span></span>
                </span>
              </button>
              <button className="mode-btn mode-heart" onClick={() => gameStore.set({ screen: 'heart-start' })}>
                <img className="mode-art" src={heartGarden} alt="" />
                <span className="mode-copy">
                  <strong>마음 도시</strong>
                  <span className="mode-description">주민의 사연을 듣고 공간으로 답해요.</span>
                  <span className="mode-action">플레이하기 <span aria-hidden="true">→</span></span>
                </span>
              </button>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
