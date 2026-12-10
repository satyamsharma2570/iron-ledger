import { useSelector } from 'react-redux';
import { selectLogs, selectRoutines, selectStats, selectToday } from '../store/selectors';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import TodayLoading from '../components/dashboard/TodayLoading';
import StatsGrid from '../components/dashboard/StatsGrid';
import RecentEntries from '../components/dashboard/RecentEntries';

/**
 * Dashboard = a thin page that selects data and hands it to small, memoised,
 * individually-tested components (see components/dashboard/*.test.jsx).
 */
export default function Dashboard() {
  useDocumentTitle('Dashboard');
  const stats = useSelector(selectStats);
  const today = useSelector(selectToday);
  const logs = useSelector(selectLogs);
  const routines = useSelector(selectRoutines);

  return (
    <section>
      <h1>Dashboard</h1>
      <div className="sub">
        {new Date().toLocaleDateString(undefined, {
          weekday: 'long',
          year: 'numeric',
          month: 'long',
          day: 'numeric',
        })}
      </div>
      <TodayLoading today={today} />
      <StatsGrid stats={stats} />
      <RecentEntries logs={logs} routines={routines} />
    </section>
  );
}
