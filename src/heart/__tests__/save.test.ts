import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createCity } from '../../game/city';
import { INDEX_KEY, importBundle, makeBundle, parseBundle, persistHeart, saveKey } from '../save';
import { cityKeyFor, newHeartSave } from '../storyEngine';

describe('저장 기록', () => {
  let storage: Map<string, string>;
  let rejectWrite: string | null;

  beforeEach(() => {
    storage = new Map();
    rejectWrite = null;
    vi.stubGlobal('window', {
      localStorage: {
        get length() { return storage.size; },
        key: (index: number) => [...storage.keys()][index] ?? null,
        getItem: (key: string) => storage.get(key) ?? null,
        setItem: (key: string, value: string) => {
          if (key === rejectWrite) throw new DOMException('저장 공간 부족', 'QuotaExceededError');
          storage.set(key, value);
        },
        removeItem: (key: string) => storage.delete(key),
      },
    });
  });

  afterEach(() => vi.unstubAllGlobals());

  it('기존 버전 파일에서 빠질 수 있는 계절과 챕터 정보는 허용한다', () => {
    const city = createCity();
    delete city.chapter;
    delete city.theme;
    const bundle = makeBundle(newHeartSave('하늘별'), city);
    delete bundle.cities;
    expect(parseBundle(JSON.stringify(bundle)).ok).toBe(true);
  });

  it('손상된 기록을 불러올 때 오류 화면으로 넘어가지 않는다', () => {
    const bundle = makeBundle(newHeartSave('하늘별'), createCity());
    expect(parseBundle(JSON.stringify({ ...bundle, heart: { ...bundle.heart, energyByChapter: null } })).ok).toBe(false);
    expect(parseBundle(JSON.stringify({ ...bundle, cities: [] })).ok).toBe(false);
    expect(parseBundle(JSON.stringify({ ...bundle, city: { ...bundle.city, buildings: [null] } })).ok).toBe(false);
  });

  it('현재 도시를 한 번만 내보내고 이전 형식의 중복 도시도 읽는다', () => {
    const save = newHeartSave('하늘별');
    const c1 = createCity();
    const c2 = createCity('C2');
    expect(persistHeart(save, c1, c2).ok).toBe(true);
    const bundle = makeBundle(save, c1);
    expect(bundle.cities).toEqual({ C2: c2 });
    const legacy = { ...bundle, cities: { ...bundle.cities, C1: c1 } };
    expect(parseBundle(JSON.stringify(legacy)).ok).toBe(true);
  });

  it('도시를 쓰지 못하면 이야기 진행과 학생 목록을 되돌린다', () => {
    const save = newHeartSave('하늘별');
    const city = createCity();
    expect(persistHeart(save, city).ok).toBe(true);
    const oldProgress = storage.get(saveKey(save.playerCode));
    const oldIndex = storage.get(INDEX_KEY);
    rejectWrite = cityKeyFor(save.playerCode);

    const nextCity = { ...city, buildings: city.buildings.slice(1) };
    expect(persistHeart({ ...save, energy: 47 }, nextCity).ok).toBe(false);
    expect(storage.get(saveKey(save.playerCode))).toBe(oldProgress);
    expect(storage.get(INDEX_KEY)).toBe(oldIndex);
  });

  it('다른 챕터의 도시를 쓰지 못한 가져오기는 기존 기록을 보존한다', () => {
    const save = newHeartSave('하늘별');
    const city = createCity();
    expect(importBundle({ ...makeBundle(save, city), cities: { C1: city, C3: createCity('C3') } }).ok).toBe(true);
    const previous = new Map(storage);
    rejectWrite = cityKeyFor(save.playerCode, 'C2');

    const incoming = { ...makeBundle({ ...save, energy: 80 }, city), cities: { C1: city, C2: createCity('C2') } };
    expect(importBundle(incoming).ok).toBe(false);
    expect(storage).toEqual(previous);

    rejectWrite = null;
    expect(importBundle(incoming).ok).toBe(true);
    expect(storage.has(cityKeyFor(save.playerCode, 'C3'))).toBe(false);
    expect(storage.has(cityKeyFor(save.playerCode, 'C2'))).toBe(true);
  });
});
