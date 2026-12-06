import { beforeEach, describe, expect, it } from 'vitest';
import { canBuild, allowedTiles, createCity } from '../../game/city';
import { CHAPTERS } from '../chapters';
import { BRIEFS } from '../designBriefs';
import { RESIDENTS, THANKS } from '../residents';
import { STORIES, chapterStories, finalStoryOf, getStory } from '../stories';
import {
  START_ENERGY,
  chapterRounds,
  cityKeyFor,
  completeRound,
  expectedTotal,
  getNextStory,
  isChapterDone,
  isChapterOpen,
  newHeartSave,
  resolveReactions,
  switchChapter,
} from '../storyEngine';
import type { HeartSave, RoundLog } from '../types';

function log(storyId: string, responseId: string): RoundLog {
  return {
    storyId,
    emotion: '기대',
    intensity: 3,
    evidenceIdx: 0,
    hypothesisIdx: 0,
    decisionNote: '이 선택으로 남는 문제도 함께 살펴볼게요.',
    responseId,
    placedTile: { x: 1, y: 1 },
    design: { palette: [], pattern: '', dataUrl: '' },
    reflection: '주민의 반응을 보고 다음에 무엇을 더 확인할지 정리했습니다.',
    createdAt: 0,
  };
}

/** 한 챕터를 첫 응답(r1)으로 끝까지 진행 */
function playChapter(save: HeartSave, pick: (id: string) => string = () => 'r1'): HeartSave {
  for (let i = 0; i < 12; i++) {
    const s = getNextStory(save);
    if (!s) break;
    save = completeRound(save, log(s.id, pick(s.id)), s);
    if (s.final) break;
  }
  return save;
}

describe('챕터 데이터', () => {
  it('교사 설정이 바뀌어도 끝낸 이야기는 다시 열리지 않고 진행 수는 정확하다', () => {
    const opening = chapterStories('C1').filter((story) => !story.locked && !story.final).slice(0, 4);
    const save = { ...newHeartSave('별명'), completed: opening.map((story) => story.id) };
    expect(getNextStory(save, { maxStories: 3 })?.final).toBe(true);
    expect(expectedTotal(save, { maxStories: 3 })).toBe(5);

    const finished = { ...save, completed: [...save.completed, finalStoryOf('C1')!.id] };
    expect(getNextStory(finished, { maxStories: 7 })).toBeNull();
    expect(expectedTotal(finished, { maxStories: 7 })).toBe(5);
  });

  it('챕터 10개, 각 챕터에 마지막 사연과 잠긴 사연이 있다', () => {
    expect(CHAPTERS.map((c) => c.id)).toEqual(Array.from({ length: 10 }, (_, i) => `C${i + 1}`));
    for (const c of CHAPTERS) {
      const list = chapterStories(c.id);
      expect(list.filter((s) => s.final)).toHaveLength(1);
      expect(list.filter((s) => s.locked).length).toBeGreaterThanOrEqual(1);
      expect(list.length).toBeGreaterThanOrEqual(5);
    }
  });

  it('사연 id 중복 없음, 모든 사연에 분석 자료(가설 3·설계안 3)와 감사 인사', () => {
    const ids = STORIES.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const s of STORIES) {
      const brief = BRIEFS[s.id];
      expect(brief, s.id).toBeTruthy();
      expect(brief.readings).toHaveLength(3);
      expect(Object.keys(brief.options).sort()).toEqual(['r1', 'r2', 'r3']);
      expect(s.responses.map((r) => r.id)).toEqual(['r1', 'r2', 'r3']);
      expect(THANKS[s.resident.id], s.resident.id).toBeTruthy();
    }
  });

  it('잠긴 사연은 같은 챕터의 응답 하나로만 열린다', () => {
    for (const locked of STORIES.filter((s) => s.locked)) {
      const openers = STORIES.flatMap((s) => s.responses.filter((r) => r.unlocksStoryId === locked.id).map(() => s));
      expect(openers, locked.id).toHaveLength(1);
      expect(openers[0].chapter).toBe(locked.chapter);
    }
  });

  it('반응 주민은 모두 등록된 역할명 주민이다 (실명 없음)', () => {
    for (const s of STORIES) for (const r of s.responses) for (const re of r.reactions) {
      if (re.residentId.startsWith('@')) continue;
      expect(RESIDENTS[re.residentId], `${s.id} ${re.residentId}`).toBeTruthy();
    }
  });

  it('챕터 지도: 사연 위치는 비어 있는 땅이고, 주변에 배치할 자리가 있다', () => {
    for (const c of CHAPTERS) {
      const city = createCity(c.id);
      expect(city.theme).toBeTruthy();
      expect(canBuild(city, c.star.x, c.star.y), `${c.id} 별 조각`).toBe(true);
      for (const s of chapterStories(c.id)) {
        if (s.tileHint === 'auto') continue;
        // 챕터 1은 기존 설계(주민이 집 앞에 서 있음)를 유지한다
        if (c.id !== 'C1') expect(canBuild(city, s.tileHint.x, s.tileHint.y), `${s.id} @${s.tileHint.x},${s.tileHint.y}`).toBe(true);
        expect(allowedTiles(city, s.tileHint, 4).size, s.id).toBeGreaterThan(5);
      }
    }
  });
});

describe('챕터 진행', () => {
  it('새 기록은 챕터 1에서 시작하고, 챕터 2는 챕터 1을 마쳐야 열린다', () => {
    let save = newHeartSave('A');
    expect(getNextStory(save)!.id).toBe('S01');
    expect(isChapterOpen(save, 'C2')).toBe(false);
    expect(isChapterOpen(save, 'C2', 'open')).toBe(true);
    save = playChapter(save);
    expect(isChapterDone(save, 'C1')).toBe(true);
    expect(isChapterOpen(save, 'C2')).toBe(true);
    expect(isChapterOpen(save, 'C3')).toBe(false);
  });

  it('챕터를 옮기면 그 챕터의 사연만 나오고, 에너지는 챕터별로 따로 관리된다', () => {
    let save = playChapter(newHeartSave('A'));
    const c1Energy = save.energy;
    save = switchChapter(save, 'C2');
    expect(save.energy).toBe(START_ENERGY);
    expect(getNextStory(save)!.id).toBe('S11');
    expect(expectedTotal(save)).toBe(6); // 잠긴 사연 제외 5 + 마지막
    save = completeRound(save, log('S11', 'r1'), getStory('S11')!);
    expect(chapterRounds(save, 'C2')).toHaveLength(1);
    save = switchChapter(save, 'C1');
    expect(save.energy).toBe(c1Energy);
    expect(getNextStory(save)).toBeNull(); // 챕터 1은 이미 끝
  });

  it('챕터 2: S14-r3(활기찬 광장)이 S15를 열고 바로 다음에 나온다', () => {
    let save = switchChapter(newHeartSave('A'), 'C2');
    save = playChapter(save, (id) => (id === 'S14' ? 'r3' : 'r1'));
    expect(save.completed).toContain('S15');
    expect(chapterRounds(save, 'C2').map((r) => r.storyId)).toEqual(['S11', 'S12', 'S13', 'S14', 'S15', 'S17', 'S16']);
  });

  it('챕터 마지막 사연의 @warm은 같은 챕터 주민으로 바뀐다', () => {
    let save = playChapter(newHeartSave('A')); // 챕터 1 주민들의 warm 반응이 있다
    save = switchChapter(save, 'C3');
    save = completeRound(save, log('S21', 'r2'), getStory('S21')!); // diver warm
    const final = finalStoryOf('C3')!;
    const who = resolveReactions(save, final.responses[0])[0].residentId;
    expect(who).toBe('diver');
  });

  it('열 챕터를 순서대로 끝까지 진행할 수 있다', () => {
    let save = newHeartSave('A');
    for (const c of CHAPTERS) {
      expect(isChapterOpen(save, c.id), c.id).toBe(true);
      save = playChapter(switchChapter(save, c.id));
      expect(isChapterDone(save, c.id), c.id).toBe(true);
    }
    expect(save.rounds.length).toBeGreaterThanOrEqual(54);
  });

  it('도시 저장 키: 챕터 1은 구버전 키 그대로, 나머지는 챕터별', () => {
    expect(cityKeyFor('하늘', 'C1')).toBe('heartcity:v1:하늘:city');
    expect(cityKeyFor('하늘', 'C3')).toBe('heartcity:v1:하늘:city:C3');
    expect(cityKeyFor('하늘', 'C10')).toBe('heartcity:v1:하늘:city:C10');
  });
});

describe('구버전 기록 호환', () => {
  beforeEach(() => undefined);
  it('chapter 필드가 없는 기록은 챕터 1로 진행된다', () => {
    const old = { ...newHeartSave('A') } as HeartSave;
    delete old.chapter;
    expect(getNextStory(old)!.id).toBe('S01');
  });
});
