import { buildingAt, canBuild, computeMetrics, formatPeriod } from './city';
import { ECO_BUILDINGS } from './buildings';
import { gameStore, saveEconomyCity, showToast } from './gameStore';
import { useGameState } from './useGame';
import type { Tile } from './types';

const facilityImages = import.meta.glob<string>('../assets/facilities/*.webp', {
  eager: true, import: 'default', query: '?url',
});

/** 경제 모드 HUD (코인·인구·기간·월수입·전력·수도·자연 + 재생/배속) */
export function EconomyHud() {
  const city = useGameState((s) => s.city);
  const running = useGameState((s) => s.running);
  const speed = useGameState((s) => s.speed);
  if (!city) return null;
  const m = computeMetrics(city);
  return (
    <header className="hud" aria-label="도시 경영 현황">
      <div className="hud-stats">
        <Stat icon="🪙" label="코인" value={city.coins.toLocaleString()} />
        <Stat icon="👥" label="인구" value={city.population.toLocaleString()} />
        <Stat icon="📅" label="기간" value={formatPeriod(city.month)} />
        <Stat icon="📈" label="월수입" value={`+${m.income}`} />
        <Stat icon="⚡" label="전력" value={String(m.power)} warn={m.power < 0} />
        <Stat icon="💧" label="수도" value={String(m.water)} warn={m.water < 0} />
        <Stat icon="🍃" label="자연" value={String(m.nature)} />
      </div>
      <div className="hud-actions">
        <button
          className="btn btn-ghost"
          aria-label={running ? '일시정지' : '재생'}
          onClick={() => gameStore.set({ running: !running })}
        >
          {running ? '⏸' : '▶️'}
        </button>
        <button
          className="btn btn-ghost"
          aria-label={`배속 ${speed === 1 ? '2배로' : '1배로'}`}
          onClick={() => gameStore.set({ speed: speed === 1 ? 2 : 1 })}
        >
          ×{speed}
        </button>
        <button
          className="btn btn-ghost"
          onClick={() => {
            const c = gameStore.get().city;
            if (c) saveEconomyCity(c);
            gameStore.set({ screen: 'menu', mode: null, city: null, running: false, tool: null, guide: null });
          }}
        >
          🏠 메뉴
        </button>
      </div>
    </header>
  );
}

export function Stat({ icon, label, value, warn }: { icon: string; label: string; value: string; warn?: boolean }) {
  return (
    <div className={`stat ${warn ? 'stat-warn' : ''}`} title={label}>
      <span aria-hidden="true">{icon}</span>
      <span className="sr-only">{label}</span>
      <b>{value}</b>
    </div>
  );
}

export function EconomyToolbar() {
  const tool = useGameState((s) => s.tool);
  const items = Object.values(ECO_BUILDINGS).filter((d) => d.buildable);
  return (
    <nav className="toolbar" aria-label="건설 도구">
      {items.map((d) => (
        <button
          key={d.key}
          className={`tool ${tool === d.key ? 'tool-on' : ''}`}
          aria-pressed={tool === d.key}
          onClick={() => gameStore.set({ tool: tool === d.key ? null : d.key })}
        >
          {facilityImages[`../assets/facilities/${d.key}.webp`]
            ? <img className="tool-facility" src={facilityImages[`../assets/facilities/${d.key}.webp`]} alt="" width="40" height="34" />
            : <span aria-hidden="true">{d.emoji}</span>}
          <span>{d.name}</span>
          <small>🪙{d.cost}</small>
        </button>
      ))}
      <button
        className={`tool ${tool === 'bulldoze' ? 'tool-on' : ''}`}
        aria-pressed={tool === 'bulldoze'}
        onClick={() => gameStore.set({ tool: tool === 'bulldoze' ? null : 'bulldoze' })}
      >
        <span aria-hidden="true">🚜</span>
        <span>철거</span>
        <small>무료</small>
      </button>
    </nav>
  );
}

/** 경제 모드 타일 클릭: 건물 배치·철거 + 비용 차감 */
export function economyTileClick(t: Tile) {
  const s = gameStore.get();
  const city = s.city;
  if (!city || !s.tool) return;
  if (s.tool === 'bulldoze') {
    const b = buildingAt(city, t.x, t.y);
    if (!b || !ECO_BUILDINGS[b.type]?.buildable) return;
    gameStore.set({ city: { ...city, buildings: city.buildings.filter((x) => x !== b) } });
    return;
  }
  const def = ECO_BUILDINGS[s.tool];
  if (!def) return;
  if (!canBuild(city, t.x, t.y)) {
    showToast('여기에는 지을 수 없어요.');
    return;
  }
  if (city.coins < def.cost) {
    showToast('🪙 코인이 부족해요.');
    return;
  }
  gameStore.set({
    city: {
      ...city,
      coins: city.coins - def.cost,
      buildings: [...city.buildings, { id: `e${Date.now().toString(36)}${t.x}${t.y}`, type: def.key, x: t.x, y: t.y }],
    },
  });
}
