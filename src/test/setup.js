import '@testing-library/jest-dom';
import { cleanup } from '@testing-library/react';

// `import.meta.env` is Vite-only syntax that Jest can't parse, so tests load a plain-object stand-in for src/config.js.
jest.mock('../config', () => require('./configStub'));

// The routine form fetches exercise-name suggestions over HTTP; tests must never touch the network.
jest.mock('../hooks/useExerciseNames', () => ({ useExerciseNames: () => ['Bench Press', 'Squat'] }));

// Every test starts with a clean DOM and clean storage so tests never depend on each other.
beforeEach(() => {
  localStorage.clear();
});
afterEach(() => {
  cleanup();
});
