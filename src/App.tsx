import { useEffect } from 'react';
import { CityCanvas } from './game/CityCanvas';
import { EconomyHud, EconomyToolbar, economyTileClick } from './game/EconomyUI';
import { startTicker } from './game/gameStore';
import { GuideBubble, Toast } from './game/Guide';
import { useGameState } from './game/useGame';
import { HeartGame } from './heart/components/HeartGame';
import { HeartStart } from './heart/components/HeartStart';
import { TeacherMode } from './heart/components/TeacherMode';
import { MainMenu } from './MainMenu';

function EconomyGame() {
  return (
    <div className="game economy-mode">
      <EconomyHud />
      <main className="map-area">
        <CityCanvas overlays={[]} onTileClick={economyTileClick} keyboardNavigation />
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
