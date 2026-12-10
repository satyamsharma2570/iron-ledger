import { memo } from 'react';
import StatCard from './StatCard';

/** The four headline numbers. `stats` comes from a memoised selector, so its identity is stable until logs/routines change. */
function StatsGrid({ stats }) {
  return (
    <div className="grid" aria-label="Summary statistics">
      <StatCard label="Total Workouts" value={stats.total} />
      <StatCard label="Current Streak" value={stats.streak} accent />
      <StatCard label="Routines Built" value={stats.routines} />
      <StatCard label="Logged This Week" value={stats.week} />
    </div>
  );
}

export default memo(StatsGrid);
