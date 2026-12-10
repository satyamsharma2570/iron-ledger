import { useState } from 'react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import StatCard from '../../components/dashboard/StatCard';
import StatsGrid from '../../components/dashboard/StatsGrid';
import RecentEntries from '../../components/dashboard/RecentEntries';
import TodayLoading from '../../components/dashboard/TodayLoading';
import ExerciseCard from '../../components/explore/ExerciseCard';
import * as helpers from '../../utils/helpers';
import * as exerciseImage from '../../utils/exerciseImage';

const inRouter = (ui) => (
  <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>{ui}</MemoryRouter>
);

describe('dashboard component set', () => {
  it('<StatCard /> shows label and value, with an optional accent', () => {
    const { container } = render(<StatCard label="Current Streak" value={7} accent />);
    expect(screen.getByText('Current Streak')).toBeInTheDocument();
    expect(container.querySelector('.value')).toHaveClass('accent');
    expect(container.querySelector('.value')).toHaveTextContent('7');
  });

  it('<StatsGrid /> renders all four stats from one object', () => {
    render(<StatsGrid stats={{ total: 12, streak: 4, routines: 3, week: 5 }} />);
    const grid = screen.getByLabelText('Summary statistics');
    expect(within(grid).getByText('Total Workouts').nextSibling).toHaveTextContent('12');
    expect(within(grid).getByText('Current Streak').nextSibling).toHaveTextContent('4');
    expect(within(grid).getByText('Routines Built').nextSibling).toHaveTextContent('3');
    expect(within(grid).getByText('Logged This Week').nextSibling).toHaveTextContent('5');
  });

  it('<TodayLoading /> prompts to log when nothing is logged', () => {
    render(inRouter(<TodayLoading today={{ hasLog: false, setsDone: 0, target: 12, names: [] }} />));
    expect(screen.getByRole('link', { name: 'Log Workout' })).toHaveAttribute('href', '/log');
  });

  it('<TodayLoading /> summarises the sets done when logged', () => {
    render(inRouter(<TodayLoading today={{ hasLog: true, setsDone: 6, target: 9, names: ['Push', 'Legs'] }} />));
    expect(screen.getByText(/sets loaded today/)).toHaveTextContent('6 of 9 sets loaded today — Push, Legs');
  });

  describe('<RecentEntries />', () => {
    const mk = (id, date, routineId) => ({
      id, date, routineId, routineName: `Routine ${id}`,
      entries: [{ exerciseName: 'Squat', sets: [{}, {}, {}] }],
    });

    it('shows an empty state with no logs', () => {
      render(inRouter(<RecentEntries logs={[]} routines={[]} />));
      expect(screen.getByText('Nothing logged yet')).toBeInTheDocument();
    });

    it('lists the 5 newest, newest first, with set counts', () => {
      const logs = Array.from({ length: 7 }, (_, i) => mk(String(i), `2026-01-0${i + 1}`, 'x'));
      render(inRouter(<RecentEntries logs={logs} routines={[]} />));
      const names = screen.getAllByText(/^Routine /).map((n) => n.textContent);
      expect(names).toEqual(['Routine 6', 'Routine 5', 'Routine 4', 'Routine 3', 'Routine 2']);
      expect(screen.getAllByText(/3 sets/)).toHaveLength(5);
    });

    it('links to the routine only if it still exists (deleted routines stay in history)', () => {
      render(inRouter(<RecentEntries logs={[mk('a', '2026-01-02', 'live'), mk('b', '2026-01-01', 'gone')]} routines={[{ id: 'live' }]} />));
      expect(screen.getByText('Routine a').closest('a')).toHaveAttribute('href', '/routines/live');
      expect(screen.getByText('Routine b').closest('a')).toBeNull();
    });
  });
});

/**
 * Lectures 79–84 — understanding re-renders.
 * The parent below re-renders on every click and builds NEW elements each time (just like a
 * real page does). We count how often the child's real render work runs: formatDate() for
 * RecentEntries, fallbackImage() for ExerciseCard. With React.memo and unchanged props, the
 * count stays flat; with changed props it goes up.
 */
describe('React.memo prevents needless re-renders', () => {
  const LOGS = [{ id: '1', date: '2026-01-02', routineId: 'r', routineName: 'Push', entries: [{ sets: [{}] }] }];
  const ROUTINES = [{ id: 'r' }];
  const EXERCISE = { id: 1, name: 'Bench Press', category: 'Chest', muscles: ['Pectorals'], image: null };

  function Parent({ children }) {
    const [count, setCount] = useState(0);
    return (
      <>
        <button onClick={() => setCount((c) => c + 1)}>parent renders: {count}</button>
        {children(count)}
      </>
    );
  }
  const clickParent = () => userEvent.click(screen.getByRole('button', { name: /parent renders/ }));

  it('<RecentEntries /> skips re-rendering when logs/routines are the same references', async () => {
    const spy = jest.spyOn(helpers, 'formatDate');
    render(inRouter(<Parent>{() => <RecentEntries logs={LOGS} routines={ROUTINES} />}</Parent>));
    const initial = spy.mock.calls.length;
    expect(initial).toBeGreaterThan(0);

    await clickParent();
    await clickParent();
    expect(screen.getByRole('button')).toHaveTextContent('parent renders: 2'); // parent DID re-render…
    expect(spy.mock.calls.length).toBe(initial); // …the memoised child did not
  });

  it('<RecentEntries /> does re-render when its data changes', async () => {
    const spy = jest.spyOn(helpers, 'formatDate');
    render(
      inRouter(
        <Parent>{(n) => <RecentEntries logs={n === 0 ? LOGS : [...LOGS]} routines={ROUTINES} />}</Parent>,
      ),
    );
    const initial = spy.mock.calls.length;
    await clickParent(); // new array reference → memo must let the render through
    expect(spy.mock.calls.length).toBeGreaterThan(initial);
  });

  it('<ExerciseCard /> re-renders only when its exercise changes', async () => {
    const spy = jest.spyOn(exerciseImage, 'fallbackImage');
    const onOpen = () => {};
    const { rerender } = render(<ExerciseCard exercise={EXERCISE} onOpen={onOpen} />);
    const initial = spy.mock.calls.length;
    expect(initial).toBeGreaterThan(0);

    rerender(<ExerciseCard exercise={EXERCISE} onOpen={onOpen} />); // same props → skipped
    expect(spy.mock.calls.length).toBe(initial);

    rerender(<ExerciseCard exercise={{ ...EXERCISE, name: 'Incline Press' }} onOpen={onOpen} />);
    expect(spy.mock.calls.length).toBeGreaterThan(initial);
    expect(screen.getByText('Incline Press')).toBeInTheDocument();
  });
});

describe('<ExerciseCard />', () => {
  const ex = { id: 1, name: 'Squat', category: 'Legs', muscles: ['Quads', 'Glutes', 'Hamstrings'], image: 'x.png' };

  it('shows name, category and at most two muscles', () => {
    render(<ExerciseCard exercise={ex} onOpen={() => {}} />);
    expect(screen.getByText('Squat')).toBeInTheDocument();
    expect(screen.getByText('Legs')).toBeInTheDocument();
    expect(screen.getByText('Quads')).toBeInTheDocument();
    expect(screen.queryByText('Hamstrings')).not.toBeInTheDocument();
  });

  it('opens with the exercise when clicked', async () => {
    const onOpen = (e) => (onOpen.arg = e);
    render(<ExerciseCard exercise={ex} onOpen={onOpen} />);
    await userEvent.click(screen.getByRole('button'));
    expect(onOpen.arg).toBe(ex);
  });

  it('falls back to a local image when the remote one fails', async () => {
    const { fireEvent } = await import('@testing-library/react');
    render(<ExerciseCard exercise={ex} onOpen={() => {}} />);
    const img = screen.getByRole('img', { name: 'Squat' });
    expect(img).toHaveAttribute('src', 'x.png');
    fireEvent.error(img);
    expect(img.getAttribute('src')).not.toBe('x.png');
  });
});
