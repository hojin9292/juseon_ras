import type { ReactNode } from 'react';

/** HUD 지표 칩 */
export function Stat({ icon, label, value, warn }: { icon: ReactNode; label: string; value: string; warn?: boolean }) {
  return (
    <div className={`stat ${warn ? 'stat-warn' : ''}`} title={label}>
      <span aria-hidden="true">{icon}</span>
      <span className="sr-only">{label}</span>
      <b>{value}</b>
    </div>
  );
}
