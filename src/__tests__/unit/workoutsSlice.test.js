import { configureStore } from '@reduxjs/toolkit';
import reducer, { createRoutine, deleteRoutine, fetchWorkouts, saveLog, updateRoutine } from '../../store/workoutsSlice';
import { workoutApi } from '../../api/workoutApi';

jest.mock('../../api/workoutApi', () => ({
  workoutApi: {
    fetchAll: jest.fn(),
    createRoutine: jest.fn(),
    updateRoutine: jest.fn(),
    deleteRoutine: jest.fn(),
    saveLog: jest.fn(),
  },
}));

const makeStore = () => configureStore({ reducer: { workouts: reducer } });

describe('workoutsSlice (async thunks + reducers)', () => {
  beforeEach(() => jest.clearAllMocks());

  it('starts idle and empty', () => {
    expect(makeStore().getState().workouts).toMatchObject({ status: 'idle', routines: [], logs: [], saving: 0 });
  });

  it('fetch: loading → succeeded', async () => {
    workoutApi.fetchAll.mockResolvedValue({ routines: [{ id: 'a' }], logs: [{ id: 'l' }] });
    const store = makeStore();
    const promise = store.dispatch(fetchWorkouts());
    expect(store.getState().workouts.status).toBe('loading');
    await promise;
    expect(store.getState().workouts).toMatchObject({ status: 'succeeded', routines: [{ id: 'a' }], logs: [{ id: 'l' }] });
  });

  it('fetch: failure stores the message', async () => {
    workoutApi.fetchAll.mockRejectedValue(new Error('disk on fire'));
    const store = makeStore();
    await store.dispatch(fetchWorkouts());
    expect(store.getState().workouts).toMatchObject({ status: 'failed', error: 'disk on fire' });
  });

  it('create / update / delete keep routines in sync', async () => {
    const store = makeStore();
    workoutApi.createRoutine.mockResolvedValue({ id: 'r1', name: 'Push' });
    await store.dispatch(createRoutine({ name: 'Push', exercises: [] }));
    expect(store.getState().workouts.routines).toHaveLength(1);

    workoutApi.updateRoutine.mockResolvedValue({ id: 'r1', name: 'Pull' });
    await store.dispatch(updateRoutine({ id: 'r1', changes: { name: 'Pull' } }));
    expect(store.getState().workouts.routines[0].name).toBe('Pull');

    workoutApi.deleteRoutine.mockResolvedValue('r1');
    await store.dispatch(deleteRoutine('r1'));
    expect(store.getState().workouts.routines).toEqual([]);
  });

  it('saveLog replaces an existing log for the same routine + date', async () => {
    const store = makeStore();
    workoutApi.saveLog.mockResolvedValueOnce({ id: '1', date: '2026-01-01', routineId: 'r1' });
    workoutApi.saveLog.mockResolvedValueOnce({ id: '2', date: '2026-01-01', routineId: 'r1' });
    await store.dispatch(saveLog({}));
    await store.dispatch(saveLog({}));
    expect(store.getState().workouts.logs.map((l) => l.id)).toEqual(['2']);
  });

  it('`saving` counts in-flight mutations and returns to 0 — even after a failure', async () => {
    const store = makeStore();
    let release;
    workoutApi.createRoutine.mockReturnValue(new Promise((r) => (release = r)));
    const pending = store.dispatch(createRoutine({ name: 'x', exercises: [] }));
    expect(store.getState().workouts.saving).toBe(1);
    release({ id: 'x' });
    await pending;
    expect(store.getState().workouts.saving).toBe(0);

    workoutApi.deleteRoutine.mockRejectedValue(new Error('nope'));
    const result = await store.dispatch(deleteRoutine('x'));
    expect(result.payload).toBe('nope'); // rejectWithValue gives components a clean string
    expect(store.getState().workouts.saving).toBe(0);
  });
});
