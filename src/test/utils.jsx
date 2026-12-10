import { render } from '@testing-library/react';
import { configureStore } from '@reduxjs/toolkit';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import workouts from '../store/workoutsSlice';
import { AuthProvider } from '../context/AuthContext';
import { ToastProvider } from '../context/ToastContext';
import { ThemeProvider } from '../context/ThemeContext';

export function makeStore(preloadedWorkouts) {
  return configureStore({
    reducer: { workouts },
    preloadedState: preloadedWorkouts ? { workouts: preloadedWorkouts } : undefined,
  });
}

export const loadedState = (routines = [], logs = []) => ({
  routines,
  logs,
  status: 'succeeded',
  error: null,
  saving: 0,
});

/** Renders `ui` inside every provider the real app uses (router, redux, auth, toast, theme). */
export function renderWithProviders(ui, { route = '/', store = makeStore() } = {}) {
  const result = render(
    <ThemeProvider>
      <Provider store={store}>
        <MemoryRouter initialEntries={[route]} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <ToastProvider>
            <AuthProvider>{ui}</AuthProvider>
          </ToastProvider>
        </MemoryRouter>
      </Provider>
    </ThemeProvider>,
  );
  return { store, ...result };
}
