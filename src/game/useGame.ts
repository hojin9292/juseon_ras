import { gameStore, type GameState } from './gameStore';
import { useStore } from './store';

export { gameStore };

export function useGameState<U>(sel: (s: GameState) => U): U {
  return useStore(gameStore, sel);
}
