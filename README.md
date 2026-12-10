# Iron Ledger — Personal Fitness & Workout Tracker

React + Vite single-page app. Evaluation 1 (vanilla HTML/CSS/JS) lives untouched in
[`evaluation-1-vanilla/`](evaluation-1-vanilla/). Evaluation 2 (Lectures 43–72) rebuilt the app in React
with routing, global state, validated forms, reusable UI components and a REST-API-powered exercise
explorer. **This is the Final Evaluation version (Lectures 73–90)**: it adds an automated test suite,
performance optimisation, environment-based production config and deployment to Vercel / Netlify.

## Run it

```bash
npm install
npm run dev            # http://localhost:5173
npm test               # run the whole Jest test suite once (120 tests)
npm run test:watch     # re-run tests on every save
npm run build          # production build into dist/
npm run preview        # serve the production build
npm run build:check    # tests + production build
```

No API key is needed. Existing Evaluation 1 data (accounts, routines, logs) is read from the same
`localStorage` keys, so it carries over in the same browser.

## Final Evaluation topics → where to find them

| Lectures | Topic | Where |
|---|---|---|
| 73–78 | Testing basics with Jest and React Testing Library | `src/__tests__/`, `jest.config.cjs`, `babel.config.cjs`, helpers in `src/test/` |
| 73–78 | Unit tests | `__tests__/unit/` — validators, helpers, selectors, Redux slice + thunks (API mocked), `withRetry` / error messages, hooks (`useDebounce` with fake timers, `useForm`, `useLocalStorage`) |
| 73–78 | UI / component tests | `__tests__/components/ui.test.jsx` — InputField, Tabs (keyboard), Modal (focus trap, Esc, scroll lock), Pagination, Dropdown; `dashboard.test.jsx` — dashboard components and ExerciseCard |
| 73–78 | Integration tests | `__tests__/integration/` — registration flow, login + protected routes + redirect-back, 404, dashboard from real store, Routines create / edit / delete / search / filter / sort, lazy-loaded Progress page |
| 73–78 | Performance: memoization | `React.memo` on `StatCard`, `StatsGrid`, `RecentEntries`, `TodayLoading`, `ExerciseCard`; `useMemo` for sorting/filtering; `useCallback` in hooks and contexts; `createSelector` in `store/selectors.js` |
| 73–78 | Lazy loading | `React.lazy` + `Suspense` for every page (`App.jsx`) **and** for the Chart.js component (`pages/Progress.jsx`) — Chart.js downloads only when the Chart tab is shown |
| 73–78 | Code splitting | page chunks from `React.lazy`; vendor chunks (`react`, `state`, `charts`, `http`) via `build.rollupOptions.output.manualChunks` in `vite.config.js` |
| 79–84 | Understanding re-renders | `pages/Dashboard.jsx` is split into small memoised components; the two "React.memo prevents needless re-renders" tests in `dashboard.test.jsx` *prove* a parent re-render does not re-render the children (and fail if `memo` is removed) |
| 79–84 | Production-ready best practices | accessibility (ARIA roles, focus management — and tests for them), no secrets in the client, hashed asset file names, no source maps in production |
| 79–84 | Mini project: tested dashboard component set | `components/dashboard/` (`StatCard`, `StatsGrid`, `TodayLoading`, `RecentEntries`, `Barbell`) + `__tests__/components/dashboard.test.jsx` |
| 79–84 | Build & deployment workflow | `npm run build` → `dist/`; `npm run build:check` runs the tests first, then builds |
| 79–84 | Environment variables & production config | `.env.example`, `src/config.js` (single place that reads `import.meta.env`), `vite.config.js` (`VITE_BASE_PATH`) |
| 79–84 | Deployment on Vercel / Netlify | `vercel.json`, `netlify.toml`, `public/_redirects` — see *Deploying* below |
| 85–90 | Capstone planning & execution | the whole app: auth · routines CRUD · logging · progress charts · third-party API explorer · theme · tests · CI/CD |
| 85–90 | Code review, debugging, polishing | see *Final checklist* below |

## Testing

**Stack:** [Jest](https://jestjs.io) + React Testing Library + `@testing-library/user-event` + jest-dom, running in
the `jsdom` environment. Babel (`babel.config.cjs`) turns JSX and modern syntax into code Node can run.
`src/config.js` is replaced by a plain stub under Jest (`src/test/setup.js`) because it reads Vite's
`import.meta.env`, which Jest can't parse.

**How the tests are organised**

| Layer | What it checks | Example |
|---|---|---|
| Unit | one pure function / reducer / hook in isolation | `validatePassword('short1')` → message |
| Component (UI) | one component, queried the way a user sees it (roles, labels, text) | Tabs: ArrowRight moves focus to the next tab |
| Integration | several pieces together through the real router, store and providers | fill the register form → land on the dashboard with the account saved |

Principles used: query by role/label (not CSS classes), use `userEvent` for real interactions, mock only
the network edge (`workoutApi` in slice tests, the canvas chart in jsdom), reset `localStorage` before every
test (`src/test/setup.js`) so tests are independent, and use Jest fake timers (`jest.useFakeTimers()`) for debounce.

`src/test/utils.jsx` exports `renderWithProviders()` — it wraps a component in the same Router / Redux /
Auth / Toast / Theme providers as `main.jsx`.

## Performance notes

- **Measure first:** `npm run build` prints every chunk's size. The first page load downloads only
  `index` + `react` + `state` (≈ 80 kB gzipped); Chart.js (≈ 54 kB gzipped) and every other page load on demand.
- **Memoisation is used where it pays off**: list items rendered many times (`ExerciseCard`) and
  components whose props rarely change (`StatCard`). Props passed to memoised components are primitives or
  referentially-stable values (selector output, `useCallback` handlers) — otherwise `memo` would never skip.
- **Derived data is computed once**: `createSelector` for store-derived stats, `useMemo` for sort/filter.
- **Debounced search** (`useDebounce`) keeps typing from triggering a render-and-fetch per keystroke.

## Deploying

The app reads its settings from environment variables (see `.env.example`). Only `VITE_*` variables reach the
browser, so never put secrets in them.

| Host | Setup |
|---|---|
| **Vercel** | Import the repo → framework "Vite" is auto-detected (`vercel.json` adds the SPA rewrite). No env vars needed — base path defaults to `/`. |
| **Netlify** | Import the repo → `netlify.toml` provides build command, `dist` folder, SPA redirect. |

The base path comes from `VITE_BASE_PATH` (default `/`). Set it only if the app is served from a sub-folder.

## Final checklist

- `npm test` passes and `npm run build` succeeds on a clean clone (`rm -rf node_modules && npm ci`).
- Deployed URL opens, a deep link (e.g. `/routines`) loads, and a refresh keeps you signed in.
- No leftover `console.log` or commented-out code.

## Evaluation 2 topics → where to find them

| Lectures | Topic | Where |
|---|---|---|
| 43–48 | Navigation layout & page structure | `components/layout/AppLayout.jsx` (sidebar + `<Outlet/>`, `NavLink` active states, skip link) |
| 43–48 | Multi-page SPA design | `App.jsx` — route map, nested routes, dynamic `:routineId`, protected/public-only routes, 404, lazy-loaded pages |
| 49–54 | Context API | `context/AuthContext.jsx`, `context/ToastContext.jsx` |
| 49–54 | Global vs local state | see *State architecture* below |
| 49–54 | Redux Toolkit | `store/` — `createSlice`, `createAsyncThunk`, memoised selectors (`createSelector`) |
| 49–54 | Async state, loading / error handling | `store/workoutsSlice.js` (`status`, `error`, `saving`), `components/ui/Feedback.jsx` (spinner, skeleton, error + retry) |
| 55–60 | Form handling | `hooks/useForm.js` (controlled inputs, touched state, submit errors), `pages/Register.jsx`, `pages/Login.jsx`, `pages/LogWorkout.jsx` |
| 55–60 | Validation strategies | `utils/validators.js` — pure validators; errors shown on blur and on submit; cross-field check (confirm password); password-strength meter |
| 55–60 | Reusable input components | `components/ui/InputField.jsx` (label, hint, error, ARIA wiring, show/hide password) |
| 61–66 | Modal | `components/ui/Modal.jsx` (portal, focus trap, Esc, scroll lock), `ConfirmDialog.jsx` |
| 61–66 | Tabs | `components/ui/Tabs.jsx` (WAI-ARIA tabs, arrow-key navigation) — Progress and Routine detail pages |
| 61–66 | Dropdowns | `components/ui/Dropdown.jsx` (listbox pattern, keyboard + click-outside) |
| 61–66 | Toast notifications | `context/ToastContext.jsx` |
| 61–66 | Search / filter / sort | `pages/Routines.jsx` (debounced search + filter + sort with `useMemo`), `pages/Explore.jsx` |
| 61–66 | Mini project: registration form with validation | `pages/Register.jsx` |
| 67–72 | Consuming REST APIs with fetch/axios | `api/exerciseApi.js` — axios instance, query params, response normalisation |
| 67–72 | Loading states, retry, error handling | `withRetry()` (exponential back-off on network / 429 / 5xx), `getErrorMessage()`, "Try again" button, offline-library fallback |
| 67–72 | Pagination, infinite scroll | `components/ui/Pagination.jsx`, `hooks/useInfiniteScroll.js` (IntersectionObserver); switch between them in Explore's **View** dropdown |
| 67–72 | Debounce | `hooks/useDebounce.js` — Explore search only calls the API 400 ms after you stop typing |
| 67–72 | CRUD app workflows | Routines: create / edit (modal) / delete (confirm) / read (list + detail); "Add to routine" from an API exercise is an update |
| 67–72 | Third-party APIs | [wger](https://wger.de/en/software/api) exercise database |
| 67–72 | Mini project: movie search / GitHub profile viewer | `pages/Explore.jsx` (exercise search app — same pattern) |

Lectures 1–42 are still covered — now in React: `useState`, `useEffect`, `useRef`, `useMemo`,
`useCallback`, custom hooks (`hooks/`), lifting state up, props, conditional rendering and lists,
React Router basics, nested/dynamic routes, protected routes and a 404 page.

## Routes

```
/login, /register          public only (signed-in users are redirected away)
/                          protected → AppLayout
  /dashboard
  /routines                list + search/filter/sort + create/edit/delete modals
  /routines/:routineId     detail (tabs: Exercises / History)
  /log?routine=<id>        log a workout
  /progress                tabs: Chart / Table
  /explore                 wger exercise browser
*                          404
```

## State architecture — global vs local

| State | Where it lives | Why |
|---|---|---|
| Signed-in user | **Context** (`AuthContext`) | needed by many screens, changes rarely |
| Toast queue | **Context** (`ToastContext`) | app-wide, any component can fire a toast |
| Routines + workout logs | **Redux Toolkit** (`workoutsSlice`) | read by 5+ screens, changed by async operations that need loading/error states |
| Derived stats (streak, totals…) | **Selectors** (`createSelector`) | computed from the store, memoised |
| Form fields, modal open/closed, active tab, dropdown open, search text | **Local** `useState` | only one component cares |
| Explore results / page / status | **Local custom hook** (`useExerciseBrowser`) | server data used by one screen only |
| Explore "View" choice | `useLocalStorage` | per-browser preference |

`api/workoutApi.js` is a localStorage-backed async "backend" (with a small artificial delay) so
the thunks, spinners and error states behave exactly as they would against a real server.

## The Explore API

Explore calls the public wger API (`https://wger.de/api/v2/`):

- browse: `GET /exerciseinfo/?language=2&limit=12&offset=…&category=…`
- search: `GET /exercise/search/?term=…&language=en`

If the service is unreachable the page shows an error with **Try again**, plus **Use offline library**,
which falls back to the bundled `public/data/exercises.json` from Evaluation 1.

## Project structure

```
src/
├── __tests__/    unit/ · components/ · integration/        (+ test/: setup.js, utils.jsx)
├── api/          exerciseApi.js (axios, retry) · workoutApi.js (localStorage "backend")
├── components/
│   ├── ui/       InputField · Modal · ConfirmDialog · Tabs · Dropdown · Pagination · Feedback
│   ├── layout/   AppLayout · ProtectedRoute · AuthShell
│   ├── routines/ RoutineFormModal      explore/ ExerciseCard · ExerciseDetailModal
│   ├── dashboard/ StatCard · StatsGrid · TodayLoading · RecentEntries · Barbell
│   ├── progress/ ProgressChart (Chart.js, lazy-loaded)
├── context/      AuthContext · ToastContext
├── hooks/        useForm · useDebounce · useInfiniteScroll · useExerciseBrowser · useLocalStorage · …
├── pages/        Login · Register · Dashboard · Routines · RoutineDetail · LogWorkout · Progress · Explore · NotFound
├── store/        index · workoutsSlice · selectors
├── config.js     environment-driven settings (VITE_* variables)
├── styles/       index.css
└── utils/        validators · helpers
```

## Good to know

- Auth is still a **front-end-only demo**: accounts live in `localStorage` (passwords unhashed) and the
  Google/Facebook buttons are simulated. A real app needs a backend.
- Routines and logs are shared by every account in the same browser (same as Evaluation 1).
- The app uses `BrowserRouter`, so the host must serve `index.html` for unknown paths — already configured for Vercel and Netlify (see *Deploying*).
