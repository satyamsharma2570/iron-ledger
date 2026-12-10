import {
  selectLastLogged,
  selectLoggedExerciseNames,
  selectStats,
  selectToday,
} from '../../store/selectors';

const log = (date, routineId = 'r1', sets = 3, name = 'Bench Press') => ({
  id: `${routineId}-${date}`,
  date,
  routineId,
  routineName: 'Push',
  entries: [{ exerciseName: name, sets: Array.from({ length: sets }, () => ({ reps: 5, weight: 50 })) }],
});
const state = (routines, logs) => ({ workouts: { routines, logs } });

describe('selectors (pure functions of the store)', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date(2026, 5, 15, 12, 0, 0)); // 15 June 2026
  });
  afterEach(() => jest.useRealTimers());

  it('selectStats counts workouts and routines', () => {
    const s = selectStats(state([{ id: 'r1', exercises: [] }], [log('2026-06-01'), log('2026-06-02')]));
    expect(s.total).toBe(2);
    expect(s.routines).toBe(1);
  });

  it('streak counts consecutive days ending today', () => {
    const logs = [log('2026-06-15'), log('2026-06-14'), log('2026-06-13')];
    expect(selectStats(state([], logs)).streak).toBe(3);
  });

  it('streak is still alive if the last log was yesterday', () => {
    expect(selectStats(state([], [log('2026-06-14'), log('2026-06-13')])).streak).toBe(2);
  });

  it('streak breaks after a gap', () => {
    expect(selectStats(state([], [log('2026-06-15'), log('2026-06-12')])).streak).toBe(1);
    expect(selectStats(state([], [log('2026-06-10')])).streak).toBe(0);
  });

  it('week counts logs from today and the previous 6 days only', () => {
    const logs = [log('2026-06-15'), log('2026-06-09'), log('2026-06-08')];
    expect(selectStats(state([], logs)).week).toBe(2);
  });

  it('selectToday sums sets and uses the routine target', () => {
    const routines = [{ id: 'r1', exercises: [{ targetSets: 3 }, { targetSets: 4 }] }];
    const t = selectToday(state(routines, [log('2026-06-15', 'r1', 5), log('2026-06-14', 'r1', 9)]));
    expect(t).toMatchObject({ hasLog: true, setsDone: 5, target: 7, names: ['Push'] });
  });

  it('selectToday falls back to a 12-set target when nothing is logged', () => {
    expect(selectToday(state([], []))).toMatchObject({ hasLog: false, setsDone: 0, target: 12 });
  });

  it('selectLastLogged keeps the newest date per routine', () => {
    const last = selectLastLogged(state([], [log('2026-06-01'), log('2026-06-10'), log('2026-06-05', 'r2')]));
    expect(last).toEqual({ r1: '2026-06-10', r2: '2026-06-05' });
  });

  it('selectLoggedExerciseNames is unique and sorted', () => {
    const names = selectLoggedExerciseNames(
      state([], [log('2026-06-01', 'r1', 1, 'Squat'), log('2026-06-02', 'r1', 1, 'Bench'), log('2026-06-03', 'r1', 1, 'Squat')]),
    );
    expect(names).toEqual(['Bench', 'Squat']);
  });

  it('selectors are memoised: same input → same reference', () => {
    const s = state([], [log('2026-06-15')]);
    expect(selectStats(s)).toBe(selectStats(s));
  });
});
