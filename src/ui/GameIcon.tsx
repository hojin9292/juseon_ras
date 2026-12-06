export type IconName =
  | 'journal' | 'gallery' | 'feather' | 'cottage'
  | 'star' | 'medal' | 'map' | 'signpost'
  | 'speaker' | 'hammer' | 'flag' | 'footsteps'
  | 'crayon' | 'paintbrush' | 'eraser' | 'camera'
  | 'bench' | 'ramp' | 'stairs' | 'traffic'
  | 'sand' | 'ice' | 'seedling' | 'water'
  | 'flower' | 'barricade' | 'lantern' | 'shrub'
  | 'destination' | 'heart' | 'daisy' | 'sprig';

export function gameIconUrl(name: IconName): string {
  return `${import.meta.env.BASE_URL}art/ui/${name}.webp`;
}

export function GameIcon({ name, size = 24 }: { name: IconName; size?: number }) {
  return <img className="game-icon" src={gameIconUrl(name)} alt="" width={size} height={size} draggable={false} />;
}
