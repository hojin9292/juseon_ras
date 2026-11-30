import { useEffect } from 'react';
import { CityCanvas } from './game/CityCanvas';
import { EconomyHud, EconomyToolbar, economyTileClick } from './game/EconomyUI';
import { gameStore, hasEconomySave, loadEconomyCity, setReducedMotion, startTicker } from './game/gameStore';
import { GuideBubble, Toast } from './game/Guide';
import { useGameState } from './game/useGame';
import { HeartGame } from './heart/components/HeartGame';
import { HeartStart } from './heart/components/HeartStart';
import { TeacherMode } from './heart/components/TeacherMode';

function MainMenu() {
  const reduced = useGameState((s) => s.reducedMotion);
  const startEconomy = () => {
    gameStore.set({
      mode: 'economy',
      city: loadEconomyCity(),
      running: true,
      screen: 'game',
      tool: null,
      guide: hasEconomySave() ? null : '아래 건설 도구로 서울 강변 도시를 키워 보세요!',
    });
  };
  return (
    <div className="screen menu-screen">
      <div className="menu-card">
        <h1>🏙️ 서울 도시 빌더</h1>
        <p className="lead">어떤 도시를 만들어 볼까요?</p>
        <div className="mode-buttons">
          <button className="mode-btn economy" onClick={startEconomy}>
            <span className="mode-icon" aria-hidden="true">
              🏗️
            </span>
            <b>도시 경영</b>
            <small>코인·인구·전력을 관리하며 도시를 키워요</small>
          </button>
          <button className="mode-btn heart" onClick={() => gameStore.set({ screen: 'heart-start' })}>
            <span className="mode-icon" aria-hidden="true">
              💗
            </span>
            <b>마음 도시</b>
            <small>주민의 마음을 읽고 공간으로 답해요</small>
          </button>
        </div>
        <div className="row-gap center wrap">
          <button className="btn btn-ghost" onClick={() => gameStore.set({ screen: 'teacher' })}>
            👩‍🏫 교사 모드
          </button>
          <label className="toggle">
            <input type="checkbox" checked={reduced} onChange={(e) => setReducedMotion(e.target.checked)} />
            <span>움직임 줄이기</span>
          </label>
        </div>
      </div>
    </div>
  );
}

function EconomyGame() {
  return (
    <div className="game economy-mode">
      <EconomyHud />
      <main className="map-area">
        <CityCanvas overlays={[]} onTileClick={economyTileClick} />
        <GuideBubble />
        <Toast />
      </main>
      <EconomyToolbar />
    </div>
  );
}

export function App() {
  const screen = useGameState((s) => s.screen);
  const mode = useGameState((s) => s.mode);
  const reduced = useGameState((s) => s.reducedMotion);
  useEffect(() => startTicker(), []);
  useEffect(() => {
    document.documentElement.classList.toggle('reduce-motion', reduced);
  }, [reduced]);
  if (screen === 'heart-start') return <HeartStart />;
  if (screen === 'teacher') return <TeacherMode />;
  if (screen === 'game' && mode === 'economy') return <EconomyGame />;
  if (screen === 'game' && mode === 'heart') return <HeartGame />;
  return <MainMenu />;
}
