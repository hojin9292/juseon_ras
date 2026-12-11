import { useEffect } from 'react';
import { useGameState } from './game/useGame';
import { HeartGame } from './heart/components/HeartGame';
import { HeartStart } from './heart/components/HeartStart';
import { TeacherMode } from './heart/components/TeacherMode';
import { MainMenu } from './MainMenu';
import { ErrorBoundary } from './ui/ErrorBoundary';

export function App() {
  const screen = useGameState((s) => s.screen);
  const reduced = useGameState((s) => s.reducedMotion);
  useEffect(() => {
    document.documentElement.classList.toggle('reduce-motion', reduced);
  }, [reduced]);
  const content =
    screen === 'heart-start' ? <HeartStart />
    : screen === 'teacher' ? <TeacherMode />
    : screen === 'game' ? <HeartGame />
    : <MainMenu />;
  return <ErrorBoundary>{content}</ErrorBoundary>;
}
