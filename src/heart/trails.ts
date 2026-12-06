import type { Chapter } from './chapters';
import type { IconName } from '../ui/GameIcon';

export const TRAIL_WIDTH = 5;
export const TRAIL_CELLS = {
  S: '출발점',
  G: '목적지',
  C: '들르는 곳',
  '.': '길',
  '#': '막힌 곳',
  X: '피할 곳',
} as const;

type Trail = {
  title: string;
  avatar: string;
  request: string;
  checkpoint: string;
  goal: string;
  hazard: string;
  hazardArt: IconName;
  checkpointArt: IconName;
  obstacle: string;
  lesson: string;
  rows: string[];
};

export const TRAILS: Record<Chapter['id'], Trail> = {
  C1: {
    title: '쉬어 가는 강변길', avatar: 'grandma',
    request: '공원에 가기 전에 벤치에 앉고 싶어. 계단 없는 길로 가자.',
    checkpoint: '벤치', goal: '공원', hazard: '계단', hazardArt: 'stairs', checkpointArt: 'bench', obstacle: '계단 대신 평평한 길로 가요.',
    lesson: '중간에 쉴 수 있는 평평한 길이 있으면 산책이 편해져요.',
    rows: ['S.X..', '#.X#.', '.C...', '.#.#.', '...#G'],
  },
  C2: {
    title: '조용한 등굣길', avatar: 'quiet',
    request: '큰 소리가 힘들어요. 조용한 쉼터를 지나 학교에 가고 싶어요.',
    checkpoint: '조용한 쉼터', goal: '학교', hazard: '시끄러운 공사장', hazardArt: 'traffic', checkpointArt: 'bench', obstacle: '소리가 큰 곳이에요. 한 칸 돌아가요.',
    lesson: '조용히 숨을 고를 수 있는 곳이 있으면 등굣길이 편해져요.',
    rows: ['....G', '.XX##', 'C....', '##.X.', 'S....'],
  },
  C3: {
    title: '모래밭 돌아 해변으로', avatar: 'wheelchair',
    request: '바퀴가 모래에 빠져요. 단단한 길로 그늘을 지나 전망대로 가요.',
    checkpoint: '그늘', goal: '바다 전망대', hazard: '푹신한 모래', hazardArt: 'sand', checkpointArt: 'bench', obstacle: '바퀴가 모래에 빠질 수 있어요. 단단한 길을 찾아요.',
    lesson: '같은 바닷가라도 발밑 재료에 따라 이동하기 쉬운 길이 달라져요.',
    rows: ['S...C', '##.X.', '.....', '.##..', '...#G'],
  },
  C4: {
    title: '미끄러운 눈길 피하기', avatar: 'regular',
    request: '시장에서 장을 볼 거야. 먼저 따뜻한 쉼터에 들르고 얼음은 피하자.',
    checkpoint: '따뜻한 쉼터', goal: '시장 입구', hazard: '얼음', hazardArt: 'ice', checkpointArt: 'cottage', obstacle: '미끄러운 얼음이에요. 눈을 치운 길로 가요.',
    lesson: '눈을 치운 길과 따뜻한 쉼터가 겨울 외출을 도와요.',
    rows: ['..#..', '.C..S', 'X..X.', '.#...', 'G..X.'],
  },
  C5: {
    title: '어린 나무를 지키는 길', avatar: 'student',
    request: '물통을 지나 텐트에 가요. 작은 솔나무는 밟지 않게 돌아가요.',
    checkpoint: '공용 물통', goal: '텐트', hazard: '어린 솔나무', hazardArt: 'seedling', checkpointArt: 'water', obstacle: '솔나무가 자라는 자리예요. 산책길을 이어 봐요.',
    lesson: '돌아서 가는 작은 선택으로 숲에서 자라는 생명을 지킬 수 있어요.',
    rows: ['G..#.', 'XX.##', '...C.', '.#X..', '...#S'],
  },
  C6: {
    title: '친구와 함께 오르는 언덕', avatar: 'wheelchair',
    request: '휠체어로 친구를 만나러 갈래요. 경사로를 지나 놀이터에 가요.',
    checkpoint: '완만한 경사로', goal: '언덕 놀이터', hazard: '높은 계단', hazardArt: 'stairs', checkpointArt: 'ramp', obstacle: '여긴 높은 계단이에요. 경사로 쪽으로 가요.',
    lesson: '완만한 경사로가 있으면 친구들과 같은 곳에서 만날 수 있어요.',
    rows: ['S.XG.', '#.X..', '.C...', '##XX.', '.....'],
  },
  C7: {
    title: '연못을 돌아 등불까지', avatar: 'traveler',
    request: '발밑 무늬를 느끼며 등불까지 가고 싶어요. 물이 닿는 쪽은 돌아가요.',
    checkpoint: '발로 느끼는 길', goal: '등불 전망대', hazard: '물가', hazardArt: 'water', checkpointArt: 'signpost', obstacle: '물에 닿는 곳이에요. 산책길 안쪽으로 가요.',
    lesson: '발밑에 느껴지는 표시는 소리나 그림과 함께 길을 알려 줘요.',
    rows: ['S....', '.XXX.', '.X.C.', '.X..#', '....G'],
  },
  C8: {
    title: '향기 골라 가는 꽃길', avatar: 'quiet',
    request: '향이 너무 진하면 머리가 아파요. 냄새가 옅은 그늘에 들르고 온실로 가요.',
    checkpoint: '향이 옅은 그늘', goal: '온실', hazard: '향이 진한 꽃밭', hazardArt: 'flower', checkpointArt: 'bench', obstacle: '향이 진한 자리예요. 옆 정원길을 골라요.',
    lesson: '같은 꽃밭도 사람마다 느끼는 향이 달라서 여러 길이 있으면 좋아요.',
    rows: ['..C.G', '.X.X#', '.X...', '.###.', '....S'],
  },
  C9: {
    title: '그림을 따라 버스 타기', avatar: 'sailor',
    request: '버스 정류장으로 가고 싶어요. 그림 안내판을 보고 공사 구역은 피해요.',
    checkpoint: '버스 그림 안내판', goal: '버스 정류장', hazard: '공사 구역', hazardArt: 'barricade', checkpointArt: 'signpost', obstacle: '공사 중인 길이에요. 그림 안내판 쪽을 살펴봐요.',
    lesson: '글을 읽기 어려울 때 그림 안내판이 혼자 길을 찾는 데 도움이 돼요.',
    rows: ['S..X.', 'XX.X.', '.C...', '..#X.', '....G'],
  },
  C10: {
    title: '발밑 등불 따라 천문대로', avatar: 'student',
    request: '발밑 등불을 지나 천문대로 가요. 빛이 너무 센 길은 별이 잘 안 보여요.',
    checkpoint: '발밑 등불', goal: '별빛 천문대', hazard: '눈부신 조명', hazardArt: 'lantern', checkpointArt: 'lantern', obstacle: '너무 밝은 곳이에요. 은은한 등불 쪽으로 가요.',
    lesson: '발밑을 비추는 조명은 걷는 길을 밝히면서도 밤하늘을 볼 수 있게 해요.',
    rows: ['..X.G', '....#', '.C.#.', '#X...', 'S....'],
  },
};

export type TrailCell = keyof typeof TRAIL_CELLS;

export function trailCell(trail: Trail, index: number): TrailCell | undefined {
  return trail.rows[Math.floor(index / TRAIL_WIDTH)]?.[index % TRAIL_WIDTH] as TrailCell | undefined;
}

export function trailNeighbors(index: number): number[] {
  const col = index % TRAIL_WIDTH;
  return [index - TRAIL_WIDTH, index + TRAIL_WIDTH, ...(col > 0 ? [index - 1] : []), ...(col + 1 < TRAIL_WIDTH ? [index + 1] : [])];
}

export function trailStart(trail: Trail): number {
  return trail.rows.join('').indexOf('S');
}

export function trailHasStop(trail: Trail, path: number[]): boolean {
  return path.some((index) => trailCell(trail, index) === 'C');
}

export function checkTrailStep(trail: Trail, path: number[], next: number): string | undefined {
  const cell = trailCell(trail, next);
  if (!trailNeighbors(path[path.length - 1]).includes(next)) return '반짝이는 옆 칸으로 길을 이어요.';
  if (path.includes(next)) return '이미 지난 칸이에요. 되돌리기로 한 걸음 물러날 수 있어요.';
  if (cell === 'X') return trail.obstacle;
  if (!cell || cell === '#') return '이곳은 지나갈 수 없어요. 옆 길로 가요.';
  if (cell === 'G' && !trailHasStop(trail, path)) return `${trail.checkpoint}부터 들러요. 지도에서 ◆를 찾아요.`;
}

export function validTrail(chapter: Chapter['id'], path: unknown): path is number[] {
  if (!Array.isArray(path) || path.length < 2 || path.length > TRAIL_WIDTH ** 2 || !path.every(Number.isInteger)) return false;
  const trail = TRAILS[chapter];
  return path[0] === trailStart(trail) && trailCell(trail, path[path.length - 1]) === 'G'
    && path.slice(1, -1).every((index) => trailCell(trail, index) !== 'G')
    && path.slice(1).every((index, offset) => !checkTrailStep(trail, path.slice(0, offset + 1), index));
}

// Hints use the remaining open tiles and visit the checkpoint before the destination.
export function trailHint(trail: Trail, path: number[]): number | undefined {
  const queue = [path];
  for (const route of queue) {
    for (const next of trailNeighbors(route[route.length - 1])) {
      if (checkTrailStep(trail, route, next)) continue;
      if (trailCell(trail, next) === 'G') return route[path.length] ?? next;
      queue.push([...route, next]);
    }
  }
}
