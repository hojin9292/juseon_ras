import { describe, expect, it } from 'vitest';
import { CHAPTERS } from '../chapters';
import { validateHeartSave } from '../save';
import { newHeartSave } from '../storyEngine';
import { checkTrailStep, TRAIL_WIDTH, trailStart, trailHint, trailCell, TRAILS, validTrail } from '../trails';

describe('길 잇기', () => {
  it('열 동네 모두 출발점에서 들르는 곳을 거쳐 목적지로 갈 수 있다', () => {
    for (const { id } of CHAPTERS) {
      const trail = TRAILS[id];
      expect(trail.rows).toHaveLength(TRAIL_WIDTH);
      expect(trail.rows.every((row) => row.length === TRAIL_WIDTH), id).toBe(true);
      const path = [trailStart(trail)];
      for (let turn = 0; turn < TRAIL_WIDTH ** 2 && trailCell(trail, path[path.length - 1]) !== 'G'; turn++) {
        const next = trailHint(trail, path);
        expect(next, id).toBeDefined();
        path.push(next!);
      }
      expect(validTrail(id, path), id).toBe(true);
    }
  });

  it('길이 건너뛰거나 계단을 지나거나 들르는 곳을 빠뜨리면 이유를 보여 준다', () => {
    const trail = TRAILS.C1;
    expect(checkTrailStep(trail, [0], 4)).toContain('옆 칸');
    expect(checkTrailStep(trail, [0, 1], 2)).toBe('계단 대신 평평한 길로 가요.');
    expect(checkTrailStep(trail, [0, 1], 0)).toContain('이미 지난 칸');
    expect(checkTrailStep(trail, [19], 24)).toContain('벤치부터');
  });

  it('기존 기록과 완료한 길을 읽고 손상된 길은 거부한다', () => {
    const save = newHeartSave('하늘별');
    const route = [0, 1, 6, 11, 12, 13, 14, 19, 24];
    expect(validateHeartSave(save)).toBeNull();
    expect(validateHeartSave({ ...save, trailRoutes: { C1: route } })).toBeNull();
    expect(validateHeartSave({ ...save, trailRoutes: { C1: [...route, 19, 24] } })).toBeTruthy();
    expect(validateHeartSave({ ...save, trailRoutes: { C11: route } })).toBeTruthy();
  });
});
