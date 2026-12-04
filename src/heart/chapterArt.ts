import riverside from '../assets/chapters/riverside.webp';
import schoolStreet from '../assets/chapters/school-street.webp';
import seaside from '../assets/chapters/seaside.webp';
import winterMarket from '../assets/chapters/winter-market.webp';
import type { Chapter } from './chapters';

export const CHAPTER_ART: Record<Chapter['id'], string> = {
  C1: riverside,
  C2: schoolStreet,
  C3: seaside,
  C4: winterMarket,
};
