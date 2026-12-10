import { memo, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { formatDate } from '../../utils/helpers';
import { EmptyState } from '../ui/Feedback';

/** Latest five logs, newest first. Sorting happens in useMemo so it re-runs only when `logs` changes. */
function RecentEntries({ logs, routines }) {
  const recent = useMemo(
    () => [...logs].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5),
    [logs],
  );
  const routineIds = useMemo(() => new Set(routines.map((r) => r.id)), [routines]);

  return (
    <div className="card" style={{ marginTop: 20 }}>
      <h2>Recent Entries</h2>
      {recent.length === 0 ? (
        <EmptyState title="Nothing logged yet">Your workout history will show up here.</EmptyState>
      ) : (
        recent.map((l) => {
          const sets = l.entries.reduce((a, e) => a + e.sets.length, 0);
          const body = (
            <>
              <div className="name">{l.routineName}</div>
              <div className="meta">
                {formatDate(l.date)} · {sets} sets
              </div>
            </>
          );
          return routineIds.has(l.routineId) ? (
            <Link key={l.id} to={`/routines/${l.routineId}`} className="exercise-row link-row">
              {body}
            </Link>
          ) : (
            <div key={l.id} className="exercise-row">
              {body}
            </div>
          );
        })
      )}
    </div>
  );
}

export default memo(RecentEntries);
