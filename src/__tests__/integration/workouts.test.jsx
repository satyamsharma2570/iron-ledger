import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../../App';
import { loadedState, makeStore, renderWithProviders } from '../../test/utils';
import { toISODate } from '../../utils/helpers';

// The real <ProgressChart> draws on a <canvas> (not available in jsdom) — swap in a stub.
jest.mock('../../components/progress/ProgressChart', () => {
  const React = require('react');
  return {
    __esModule: true,
    default: ({ points }) =>
      React.createElement('div', { 'data-testid': 'chart' }, `chart with ${points.length} points`),
  };
});

const DATA_KEY = 'ironledger_data_v1';
const routine = (id, name, exerciseNames = ['Bench Press']) => ({
  id,
  name,
  createdAt: 1,
  exercises: exerciseNames.map((n, i) => ({ id: `${id}-${i}`, name: n, targetSets: 3, targetReps: 8 })),
});
const logFor = (id, date, routineId, routineName, exerciseName = 'Bench Press', weights = [60, 70]) => ({
  id,
  date,
  routineId,
  routineName,
  entries: [{ exerciseName, sets: weights.map((w) => ({ reps: 5, weight: w })) }],
});

/** Sign in + put routines/logs into the same localStorage "backend" the app reads. */
function seed({ routines = [], logs = [] } = {}) {
  localStorage.setItem('ironledger_users_v1', JSON.stringify([{ username: 'ironmike', email: 'm@x.com', password: 'lifting123' }]));
  localStorage.setItem('ironledger_session_v1', 'ironmike');
  localStorage.setItem(DATA_KEY, JSON.stringify({ routines, logs }));
}

describe('Dashboard (store → selectors → components)', () => {
  beforeEach(() => jest.clearAllMocks());

  it('shows empty states for a brand-new account', async () => {
    seed();
    renderWithProviders(<App />, { route: '/dashboard' });
    expect(await screen.findByText('Nothing logged yet')).toBeInTheDocument();
    expect(screen.getByText(/No sets logged yet today/)).toBeInTheDocument();
  });

  it("reflects today's logged sets and the headline stats", async () => {
    const today = toISODate();
    seed({
      routines: [routine('r1', 'Push Day')],
      logs: [logFor('l1', today, 'r1', 'Push Day')],
    });
    renderWithProviders(<App />, { route: '/dashboard' });

    expect(await screen.findByText(/sets loaded today/)).toHaveTextContent('2 of 3 sets loaded today — Push Day');
    const grid = screen.getByLabelText('Summary statistics');
    expect(within(grid).getByText('Total Workouts').nextSibling).toHaveTextContent('1');
    expect(within(grid).getByText('Routines Built').nextSibling).toHaveTextContent('1');
    expect(within(grid).getByText('Current Streak').nextSibling).toHaveTextContent('1');
    expect(screen.getByRole('link', { name: /Push Day/ })).toHaveAttribute('href', '/routines/r1');
  });
});

describe('Routines (CRUD, search, filter)', () => {
  const routines = [
    routine('r1', 'Push Day', ['Bench Press', 'Overhead Press']),
    routine('r2', 'Leg Day', ['Squat']),
    routine('r3', 'Pull Day', ['Deadlift', 'Row']),
  ];

  it('lists every routine with an exercise count', async () => {
    seed({ routines });
    renderWithProviders(<App />, { route: '/routines' });
    expect(await screen.findByText('Showing 3 of 3')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Push Day' })).toBeInTheDocument();
    expect(screen.getAllByText(/2 exercises/)).toHaveLength(2);
  });

  it('search matches routine names and exercise names (debounced)', async () => {
    seed({ routines });
    const user = userEvent.setup();
    renderWithProviders(<App />, { route: '/routines' });
    await screen.findByText('Showing 3 of 3');

    await user.type(screen.getByLabelText('Search'), 'squat'); // exercise name inside Leg Day
    expect(await screen.findByText('Showing 1 of 3')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Leg Day' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Push Day' })).not.toBeInTheDocument();
  });

  it('shows "No matches" and "Clear filters" restores the list', async () => {
    seed({ routines });
    const user = userEvent.setup();
    renderWithProviders(<App />, { route: '/routines' });
    await screen.findByText('Showing 3 of 3');
    await user.type(screen.getByLabelText('Search'), 'zzzz');
    expect(await screen.findByText('No matches')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(await screen.findByText('Showing 3 of 3')).toBeInTheDocument();
  });

  it('filter dropdown: "Never logged" hides routines that have history', async () => {
    seed({ routines, logs: [logFor('l1', '2026-01-01', 'r1', 'Push Day')] });
    const user = userEvent.setup();
    renderWithProviders(<App />, { route: '/routines' });
    await screen.findByText('Showing 3 of 3');
    await user.click(screen.getByRole('button', { name: /Show/ }));
    await user.click(screen.getByRole('option', { name: 'Never logged' }));
    expect(await screen.findByText('Showing 2 of 3')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Push Day' })).not.toBeInTheDocument();
  });

  it('sort dropdown: Name A–Z reorders the cards', async () => {
    seed({ routines });
    const user = userEvent.setup();
    renderWithProviders(<App />, { route: '/routines' });
    await screen.findByText('Showing 3 of 3');
    await user.click(screen.getByRole('button', { name: /Sort by/ }));
    await user.click(screen.getByRole('option', { name: 'Name A–Z' }));
    const order = [...document.querySelectorAll('.routine-card h2')].map((h) => h.textContent);
    expect(order).toEqual(['Leg Day', 'Pull Day', 'Push Day']);
  });

  it('delete: confirm dialog → removes from the list, store and storage, then toasts', async () => {
    seed({ routines });
    const user = userEvent.setup();
    renderWithProviders(<App />, { route: '/routines' });
    await screen.findByText('Showing 3 of 3');

    const card = screen.getByRole('link', { name: 'Leg Day' }).closest('article');
    await user.click(within(card).getByRole('button', { name: 'Delete' }));
    const dialog = screen.getByRole('dialog', { name: 'Delete routine?' });
    expect(dialog).toHaveTextContent('"Leg Day" will be removed');
    await user.click(within(dialog).getByRole('button', { name: 'Delete' }));

    expect(await screen.findByText('Deleted "Leg Day"')).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole('link', { name: 'Leg Day' })).not.toBeInTheDocument());
    expect(JSON.parse(localStorage.getItem(DATA_KEY)).routines).toHaveLength(2);
  });

  it('delete: Cancel keeps the routine', async () => {
    seed({ routines });
    const user = userEvent.setup();
    renderWithProviders(<App />, { route: '/routines' });
    await screen.findByText('Showing 3 of 3');
    await user.click(within(screen.getByRole('link', { name: 'Leg Day' }).closest('article')).getByRole('button', { name: 'Delete' }));
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Leg Day' })).toBeInTheDocument();
  });

  it('create: validation, add exercises, save → appears in the list and storage', async () => {
    seed();
    const user = userEvent.setup();
    renderWithProviders(<App />, { route: '/routines' });
    await screen.findByText('No routines yet');
    await user.click(screen.getAllByRole('button', { name: '+ New Routine' })[0]);
    const dialog = screen.getByRole('dialog', { name: 'New Routine' });

    // empty name → error; no exercises → error
    await user.click(within(dialog).getByRole('button', { name: 'Save Routine' }));
    expect(within(dialog).getByText('Give the routine a name')).toBeInTheDocument();
    await user.type(within(dialog).getByLabelText('Routine name'), 'Full Body A');
    await user.click(within(dialog).getByRole('button', { name: 'Save Routine' }));
    expect(within(dialog).getByText('Add at least one exercise')).toBeInTheDocument();

    // add an exercise (and reject a duplicate)
    await user.type(within(dialog).getByLabelText('Exercise'), 'Squat');
    await user.click(within(dialog).getByRole('button', { name: '+ Add Exercise' }));
    expect(within(dialog).getByText('3 × 10')).toBeInTheDocument();
    await user.type(within(dialog).getByLabelText('Exercise'), 'squat');
    await user.click(within(dialog).getByRole('button', { name: '+ Add Exercise' }));
    expect(within(dialog).getByText('That exercise is already in this routine')).toBeInTheDocument();

    await user.click(within(dialog).getByRole('button', { name: 'Save Routine' }));
    expect(await screen.findByText('Routine saved')).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(screen.getByRole('link', { name: 'Full Body A' })).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem(DATA_KEY)).routines[0]).toMatchObject({ name: 'Full Body A' });
  });

  it('edit: the modal is pre-filled and saving updates the card', async () => {
    seed({ routines: [routine('r1', 'Push Day')] });
    const user = userEvent.setup();
    renderWithProviders(<App />, { route: '/routines' });
    await screen.findByText('Showing 1 of 1');
    await user.click(screen.getByRole('button', { name: 'Edit' }));
    const dialog = screen.getByRole('dialog', { name: 'Edit Routine' });
    const nameInput = within(dialog).getByLabelText('Routine name');
    expect(nameInput).toHaveValue('Push Day');
    await user.clear(nameInput);
    await user.type(nameInput, 'Chest Day');
    await user.click(within(dialog).getByRole('button', { name: 'Save Changes' }));
    expect(await screen.findByRole('link', { name: 'Chest Day' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Push Day' })).not.toBeInTheDocument();
  });

  it('the first-run empty state offers to create a routine', async () => {
    seed();
    renderWithProviders(<App />, { route: '/routines' });
    expect(await screen.findByText('No routines yet')).toBeInTheDocument();
    await userEvent.click(screen.getAllByRole('button', { name: '+ New Routine' })[1]);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });
});

describe('Routine detail + Progress', () => {
  it('routine detail loads by :routineId and opens on the Exercises tab', async () => {
    seed({ routines: [routine('r1', 'Push Day', ['Bench Press'])] });
    renderWithProviders(<App />, { route: '/routines/r1' });
    expect(await screen.findByRole('heading', { name: 'Push Day' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /Exercises/ })).toHaveAttribute('aria-selected', 'true');
  });

  it('Progress: empty state without logs', async () => {
    seed();
    renderWithProviders(<App />, { route: '/progress' });
    expect(await screen.findByText('No progress data yet')).toBeInTheDocument();
  });

  it('Progress: lazy-loads the chart tab and shows the data table', async () => {
    seed({
      routines: [routine('r1', 'Push Day')],
      logs: [logFor('l1', '2026-01-01', 'r1', 'Push Day', 'Bench Press', [60, 70]), logFor('l2', '2026-01-08', 'r1', 'Push Day', 'Bench Press', [75])],
    });
    const user = userEvent.setup();
    renderWithProviders(<App />, { route: '/progress' });

    expect(await screen.findByTestId('chart')).toHaveTextContent('chart with 2 points'); // React.lazy resolved
    await user.click(screen.getByRole('tab', { name: 'Table' }));
    const rows = screen.getAllByRole('row').slice(1); // skip header
    expect(rows).toHaveLength(2);
    expect(rows[0]).toHaveTextContent('75'); // newest first
    expect(rows[1]).toHaveTextContent('70');
  });
});

describe('store wiring', () => {
  it('renderWithProviders accepts a preloaded store (used for fast, API-free tests)', async () => {
    const store = makeStore(loadedState([routine('r1', 'Preloaded')]));
    localStorage.setItem('ironledger_users_v1', JSON.stringify([{ username: 'a1b', email: 'a@b.co', password: 'password1' }]));
    localStorage.setItem('ironledger_session_v1', 'a1b');
    localStorage.setItem(DATA_KEY, JSON.stringify({ routines: [routine('r1', 'Preloaded')], logs: [] }));
    renderWithProviders(<App />, { route: '/routines', store });
    expect(await screen.findByRole('link', { name: 'Preloaded' })).toBeInTheDocument();
  });
});
