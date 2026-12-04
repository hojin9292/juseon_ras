import { describe, expect, it } from 'vitest';
import { STORIES, getStory } from '../stories';
import {
  completeRound,
  expectedTotal,
  getNextStory,
  getWeather,
  newHeartSave,
  reflectionBonus,
  resolveReactions,
  supplementRound,
} from '../storyEngine';
import type { HeartSave, RoundLog } from '../types';

function log(storyId: string, responseId: string, reflection = '열 글자 이상 성찰입니다'): RoundLog {
  return {
    storyId,
    emotion: '서운함',
    intensity: 3,
    evidenceIdx: 0,
    responseId,
    placedTile: { x: 4, y: 2 },
    design: { palette: [], pattern: '', dataUrl: '' },
    reflection,
    createdAt: 0,
  };
}

/** 정해진 응답 선택 규칙으로 끝까지 진행하고 사연 순서를 돌려준다 */
function playThrough(choose: (storyId: string) => string, opts = {}): { order: string[]; save: HeartSave } {
  let save = newHeartSave('TEST');
  save.energy = 999;
  const order: string[] = [];
  for (let i = 0; i < 20; i++) {
    const story = getNextStory(save, opts);
    if (!story) break;
    order.push(story.id);
    save = completeRound(save, log(story.id, choose(story.id)), story);
  }
  return { order, save };
}

describe('스토리 엔진', () => {
  it('사연 데이터: 챕터 1은 8개, 전체 29개, 각 응답 3개', () => {
    expect(STORIES.filter((s) => s.chapter === 'C1')).toHaveLength(8);
    expect(STORIES).toHaveLength(29);
    STORIES.forEach((s) => {
      expect(s.responses).toHaveLength(3);
      expect(s.text).toHaveLength(3);
    });
  });

  it('① S01-r2 선택 시 S02가 열리고 바로 다음 사연으로 나온다', () => {
    let save = newHeartSave('A');
    const s1 = getNextStory(save)!;
    expect(s1.id).toBe('S01');
    save = completeRound(save, log('S01', 'r2'), s1);
    expect(save.unlocked).toContain('S02');
    expect(getNextStory(save)!.id).toBe('S02');
  });

  it('S01-r1 선택 시 S02는 열리지 않고 건너뛴다', () => {
    const { order } = playThrough(() => 'r1');
    expect(order).not.toContain('S02');
    expect(order[1]).toBe('S03');
  });

  it('② S04-r2 선택 시 S05는 끝까지 등장하지 않는다', () => {
    const { order } = playThrough((id) => (id === 'S04' ? 'r2' : 'r1'));
    expect(order).not.toContain('S05');
    expect(order[order.length - 1]).toBe('S08');
  });

  it('S04-r1 선택 시 S05가 열리고 바로 다음에 나온다', () => {
    const { order } = playThrough((id) => (id === 'S04' ? 'r1' : 'r3'));
    expect(order.indexOf('S05')).toBe(order.indexOf('S04') + 1);
  });

  it('③ S08은 어떤 경로든 항상 마지막', () => {
    const paths: ((id: string) => string)[] = [() => 'r1', () => 'r2', () => 'r3', (id) => (id === 'S01' ? 'r2' : 'r1')];
    paths.forEach((p) => {
      const { order } = playThrough(p);
      expect(order[order.length - 1]).toBe('S08');
      expect(order.filter((x) => x === 'S08')).toHaveLength(1);
    });
  });

  it('전체 8개 경로(S01-r2, S04-r1)에서는 S08이 7개 사연 뒤에 나온다', () => {
    const { order } = playThrough((id) => (id === 'S01' ? 'r2' : id === 'S04' ? 'r1' : 'r3'));
    expect(order).toEqual(['S01', 'S02', 'S03', 'S04', 'S05', 'S06', 'S07', 'S08']);
  });

  it('교사 모드: 사연 4개 제한 시 S08이 4번째 다음에 등장', () => {
    const { order } = playThrough(() => 'r2', { maxStories: 4 });
    expect(order).toHaveLength(5);
    expect(order[4]).toBe('S08');
  });

  it('교사 모드: 꺼진 사연은 등장하지 않는다', () => {
    const { order } = playThrough(() => 'r1', { enabled: ['S01', 'S03'] });
    expect(order).toEqual(['S01', 'S03', 'S08']);
  });

  describe('④ 마음 날씨', () => {
    const base = newHeartSave('W');
    const withRounds = (pairs: [string, string][]): HeartSave => ({
      ...base,
      rounds: pairs.map(([s, r]) => log(s, r)),
    });
    it('warm 3번 → 맑음', () => {
      expect(getWeather(withRounds([['S01', 'r1'], ['S01', 'r3'], ['S03', 'r1']])).label).toBe('맑음');
    });
    it('warm 1 + mixed 2 → 구름 조금', () => {
      expect(getWeather(withRounds([['S01', 'r1'], ['S01', 'r2'], ['S03', 'r3']])).label).toBe('구름 조금');
    });
    it('라운드 없음 / mixed만 → 흐림', () => {
      expect(getWeather(base).label).toBe('흐림');
      expect(getWeather(withRounds([['S01', 'r2'], ['S07', 'r2']])).label).toBe('흐림');
    });
    it('cool 우세 → 비', () => {
      // S07-r1은 warm+cool=0, cool만 있는 라운드를 흉내 내기 위해 resolvedReactions 사용
      const cool = { ...log('S07', 'r1'), resolvedReactions: [{ residentId: 'driver', text: '', mood: 'cool' as const }] };
      expect(getWeather({ ...base, rounds: [cool, log('S01', 'r2')] }).label).toBe('비');
    });
    it('최근 3개만 반영', () => {
      const s = withRounds([['S01', 'r2'], ['S01', 'r2'], ['S01', 'r1'], ['S01', 'r1'], ['S01', 'r1']]);
      expect(getWeather(s).label).toBe('맑음');
    });
  });

  it('에너지: 비용 차감 + 성찰 보상 (10자 +10, 30자 +15)', () => {
    expect(reflectionBonus('짧아요')).toBe(0);
    expect(reflectionBonus('열 글자를 넘는 문장')).toBe(10);
    expect(reflectionBonus('가'.repeat(30))).toBe(15);
    const s1 = getStory('S01')!;
    const a = completeRound(newHeartSave('E'), log('S01', 'r1', '가'.repeat(30)), s1);
    expect(a.energy).toBe(30 - 10 + 15);
  });

  it('일기장 성찰 보완: +5, 라운드당 1회', () => {
    let s = completeRound(newHeartSave('D'), log('S01', 'r1'), getStory('S01')!);
    const e = s.energy;
    s = supplementRound(s, 0, '한 줄 더 써 봤어요');
    expect(s.energy).toBe(e + 5);
    s = supplementRound(s, 0, '또 써 봤어요 한 번 더');
    expect(s.energy).toBe(e + 5);
  });

  it('S08 반응은 이전 warm 반응 주민으로 치환된다', () => {
    let s = newHeartSave('F');
    s = completeRound(s, log('S03', 'r1'), getStory('S03')!);
    const r = resolveReactions(s, getStory('S08')!.responses[0]);
    expect(r[0].residentId).toBe('student');
  });

  it('HUD 전체 사연 수: 기본 6, S02·S05 열리면 8', () => {
    expect(expectedTotal(newHeartSave('T'))).toBe(6);
    const { save } = playThrough((id) => (id === 'S01' ? 'r2' : id === 'S04' ? 'r1' : 'r3'));
    expect(expectedTotal(save)).toBe(8);
  });
});
