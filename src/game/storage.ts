// localStorage 안전 래퍼 — 사생활 보호 모드·용량 초과에서도 크래시하지 않는다.
export function lsGet(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function lsSet(key: string, value: string): boolean {
  try {
    window.localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

export function lsRemove(key: string): boolean {
  try {
    window.localStorage.removeItem(key);
    return true;
  } catch {
    return false;
  }
}

/** 여러 키를 갱신하다 실패하면 이 호출에서 쓴 값만 원래대로 돌린다. */
export function lsCommit(entries: ReadonlyMap<string, string | null>): boolean {
  const changes = [...entries].map(([key, next]) => {
    const previous = lsGet(key);
    const size = (value: string | null) => value === null ? 0 : key.length + value.length;
    return { key, previous, next, delta: size(next) - size(previous) };
  }).filter(({ previous, next }) => previous !== next);
  // 줄어드는 키를 먼저 반영하면 전체 크기가 줄어드는 교체에서 일시적으로 한도를 넘기지 않는다.
  changes.sort((a, b) => a.delta - b.delta);
  const write = (key: string, value: string | null) => value === null ? lsRemove(key) : lsSet(key, value);
  for (let i = 0; i < changes.length; i++) {
    const { key, next } = changes[i];
    if (write(key, next)) continue;
    for (let j = i - 1; j >= 0; j--) {
      const { key: rollbackKey, previous } = changes[j];
      write(rollbackKey, previous);
    }
    return false;
  }
  return true;
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

export function lsKeys(prefix: string): string[] {
  const out: string[] = [];
  try {
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i);
      if (k && k.startsWith(prefix)) out.push(k);
    }
  } catch {
    /* 무시 */
  }
  return out;
}

export function readJson<T>(key: string): T | null {
  const raw = lsGet(key);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}
