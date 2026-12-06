import riverside from '../assets/chapters/riverside.webp';
import schoolStreet from '../assets/chapters/school-street.webp';
import seaside from '../assets/chapters/seaside.webp';
import winterMarket from '../assets/chapters/winter-market.webp';
import pineCamp from '../assets/chapters/pine-camp.webp';
import rainbowHill from '../assets/chapters/rainbow-hill.webp';
import lanternPond from '../assets/chapters/lantern-pond.webp';
import seedGarden from '../assets/chapters/seed-garden.webp';
import rainbowStation from '../assets/chapters/rainbow-station.webp';
import starlight from '../assets/chapters/starlight.webp';
import type { Chapter } from './chapters';

export const CHAPTER_ART: Record<Chapter['id'], string> = {
  C1: riverside,
  C2: schoolStreet,
  C3: seaside,
  C4: winterMarket,
  C5: pineCamp,
  C6: rainbowHill,
  C7: lanternPond,
  C8: seedGarden,
  C9: rainbowStation,
  C10: starlight,
};
