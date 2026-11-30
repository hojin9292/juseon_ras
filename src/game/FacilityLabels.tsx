import { buildingName, ECO_BUILDINGS, FACILITIES } from './buildings';
import type { OverlayItem } from './CityCanvas';
import type { Building } from './types';

export function facilityOverlays(buildings: Building[], selectedId: string | null, onInspect: (id: string) => void): OverlayItem[] {
  const visited = new Set<string>();
  const facilities = buildings.filter(({ type }) => Object.prototype.hasOwnProperty.call(FACILITIES, type));
  const output: OverlayItem[] = [];
  for (const facility of facilities) {
    if (visited.has(facility.id)) continue;
    const cluster = [facility];
    visited.add(facility.id);
    for (const tile of cluster) {
      for (const other of facilities) {
        if (other.type !== tile.type || visited.has(other.id) || Math.abs(other.x - tile.x) + Math.abs(other.y - tile.y) !== 1) continue;
        cluster.push(other);
        visited.add(other.id);
      }
    }
    const name = buildingName(facility.type);
    const active = cluster.some(({ id }) => id === selectedId);
    output.push({
      id: `facility-${facility.id}`, tile: facility, buildingId: facility.id, dy: -5,
      node: (
        <button type="button" className="facility-label" aria-label={`${name} 정보`} aria-pressed={active}
          onClick={() => onInspect(facility.id)}>
          <span aria-hidden="true" style={{ background: FACILITIES[facility.type].color }} />
          {name}{cluster.length > 1 && <small>×{cluster.length}</small>}
        </button>
      ),
    });
  }
  return output;
}

export function FacilityInfo({ building, onClose }: { building: Building; onClose: () => void }) {
  const info = FACILITIES[building.type];
  const economy = ECO_BUILDINGS[building.type];
  return (
    <aside className="facility-info" aria-label="선택한 건물" aria-live="polite">
      <div><strong>{building.label ?? buildingName(building.type)}</strong>
        <button type="button" className="btn btn-ghost" onClick={onClose} aria-label="건물 정보 닫기">×</button>
      </div>
      {info && <><p className="facility-feature">{info.feature}</p><p>{info.function}</p></>}
      {economy && (
        <ul aria-label="월간 도시 영향">
          {[['수입', economy.income], ['전력', economy.power], ['수도', economy.water], ['자연', economy.nature]].map(([label, number]) =>
            number !== 0 && <li key={label}>{label} {Number(number) > 0 ? '+' : ''}{number}</li>)}
        </ul>
      )}
    </aside>
  );
}
