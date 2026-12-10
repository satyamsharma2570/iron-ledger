import { memo } from 'react';

/**
 * One number on the dashboard.
 * React.memo → re-renders only when `label`, `value` or `accent` change. Without it,
 * all four cards re-render every time the Dashboard re-renders (e.g. a new log arrives
 * that only changes one stat). All props are primitives, so the default shallow
 * comparison is enough.
 */
function StatCard({ label, value, accent = false }) {
  return (
    <div className="stat">
      <div className="label">{label}</div>
      <div className={`value ${accent ? 'accent' : ''}`}>{value}</div>
    </div>
  );
}

export default memo(StatCard);
