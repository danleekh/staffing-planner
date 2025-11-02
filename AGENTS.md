# Repository Guidelines

## Project Structure & Module Organization
The Wails bootstrap in `main.go` binds the Go backend with the Vite-powered frontend.
- `backend/` holds the Go services plus `app_test.go` for regression coverage.
- `frontend/src/` contains React+TypeScript views (`EngineerInitiativeView.tsx`, `InitiativesView.tsx`) and shared utilities in `components/` and `scheduleUtils.ts`.
- `data/` stores example staffing plans (`staffing-plan.yaml`) that drive development fixtures.
- `build/` and `docs/` house generated binaries, icons, and design references—only touch them when deliberately updating assets.

## Build, Test, and Development Commands
- `wails dev` — launches the desktop shell with live-reloading frontend.
- `npm install --prefix frontend` — installs frontend dependencies; run after pulling new UI code.
- `npm run build --prefix frontend` — type-checks and bundles the React app for production.
- `go test ./backend/...` — executes backend unit tests; add new suites under `backend/`.
- `wails build` — produces production binaries into `build/bin/`.

## Coding Style & Naming Conventions
Use `gofmt` (runs automatically via most editors) before committing Go files, and favor short, descriptive exported names (e.g., `LoadAllocations`). React/TS code uses 2-space indentation, PascalCase for components (`ScheduleTable`), and camelCase for hooks/utilities. Keep shared UI logic in `frontend/src/components/` and colocate view-specific styles alongside the component (`App.css`, `style.css`). Keep raw data files in `data/` to simplify sync.

## Testing Guidelines
Backend logic should be covered with table-driven tests in `*_test.go` files; mirror the production package under test. When introducing new data transforms, add cases to `backend/app_test.go` or split into targeted `_test.go` files. There is no frontend test harness today; if you add one, place specs in `frontend/src/__tests__/` and add the invocation to this guide. Keep sample updates in `data/examples/` so manual verification stays current.

## Commit & Pull Request Guidelines
Recent history uses concise, imperative subjects (`Show week numbers`). Keep commits scoped and avoid combining backend and frontend changes unless they are inseparable. Pull requests should include:
- A short narrative of the change and rationale.
- Screenshots or GIFs for any UI impact (engineer or initiative views).
- Links to related planning docs in `docs/` or tickets.
Call out data format changes so reviewers can update `staffing-plan.yaml` and downstream tooling.

## Data & Configuration Tips
Use `data/staffing-plan.yaml` as the canonical development dataset; engineers now reference teams via `team_id`, and `team_assignments` map teams to initiatives. Update `allocation_description.txt` whenever the schema shifts. Adjust runtime options through `wails.json`, and keep environment-specific tweaks isolated to that file so other contributors can reproduce builds without extra flags.
