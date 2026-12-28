# Project Progress – Sweety Blood Glucose Tracker

## Module Status

| Module | Description | Status | Notes |
|---|---|---|---|
| **Module 1** | Project Initialization (Git, React + Vite, Tailwind, Express ESM, CORS, Proxy, Health API, Welcome UI) | Completed | Verified build, CORS, `/api/health`, and Vite proxy |
| **Module 2** | Database Schema, Prisma Setup & Seed | Completed | `sweety_db` connected, migration `20261227000000_init` applied, `users` & `readings` tables created, `readings_value_range_check` verified |
| **Module 3** | Backend Core & Authentication API | Completed | Auth endpoints, Zod v4 validation (72-byte bcrypt limit), HTTP-only cookie JWT, token revocation on logout, centralized error handler, 16/16 Jest + Supertest tests passing (mocked Prisma while local DB is stopped) |
| **Module 4** | Backend Readings CRUD API | Completed | Protected CRUD endpoints, exact business validation messages, real calendar/future-date checks, `$transaction` + `P2002` concurrency protection, strict user isolation, date desc + slot-order sorting, 33/33 total tests passing (mocked Prisma while local DB is stopped) |
| **Module 5** | Backend Reports API | Completed | Daily, month-to-date, and previous-month endpoints with Prisma aggregation, 1-decimal rounding, Jan→Dec & leap-year handling, empty-state safety, 45/45 total Jest + Supertest tests passing |
| **Module 6** | Backend Automated Testing (Isolated PostgreSQL) | Completed | `sweety_test_db` created & migrated, `readings_value_range_check` verified, **42/42** real PostgreSQL Jest + Supertest integration tests passing |
| **Module 7** | Frontend Design System & Layout | Completed | Design tokens (`Plus Jakarta Sans`), 13 reusable UI components, `DashboardLayout`, `Navbar`, `ProtectedRoute`, React Router & placeholders; Vite build passed |
| **Module 8** | Authentication Frontend | Completed | Split-screen `AuthLayout` (SVG illustration), `LoginPage`, `RegisterPage`, `authService`, `AuthContext`, `useAuth`, `ProtectedRoute`, `PublicOnlyRoute`, Axios 401 handler; Vite build passed, zero `localStorage` usage |
| **Module 9** | Glucose Overview Dashboard | Completed | Live report controls, 4 stat cards (purple Average, coral Highest, green Lowest, blue Readings), trend placeholder, daily slot CRUD cards, `ReadingModal`, `readingService`, `reportService`; Vite build passed |
| **Module 10** | Reading Management Frontend | Completed | Reusable `ReadingForm` modal (auto open slot, occupied-slot lookup, double-submit guard, edit/create validation), live `ReadingsPage` (Logbook), delete `ConfirmDialog`, Dashboard integration; Vite build passed |
| **Module 11** | Reading History & Pagination | Completed | Server-side SQL pagination (`page`, `limit`, max `100`, stable enum sorting), paginated Logbook UI with auto step-back on last-item delete, 42/42 DB tests passing, Vite build passed |
| **Module 12** | Glucose Trend Visualization (Recharts) | Completed | Dedicated `GET /api/reports/trends` endpoint (`groupBy` daily averages, `null` gaps), theme-aware Recharts `GlucoseTrendChart`, integrated into Dashboard, **45/45** DB tests passing, Vite build passed |
| **Module 13 (Optional)** | Frontend Testing | Pending | Vitest + React Testing Library |
| **Module 14** | Docker Configuration | In Progress | Dockerfiles, `nginx.conf`, `.dockerignore`, `docker-compose.yml`, `.env.docker.example`, and `seed.js` validated (`docker compose config` exit 0, 51/51 DB tests); awaiting Docker Desktop engine start to verify `docker compose up --build` |
| **Bonus: AI Assistant** | Groq AI Health Assistant | Completed | Authenticated `/api/assistant/{status,chat}` with medical-safety prompt, opt-in anonymous 7-day summary, floating Light/Dark `AssistantWidget`, key stored strictly in gitignored `server/.env`, **52/52** DB tests passing |
| **Module 15** | Final UI Polish & Quality Assurance | Completed | Scrubbed leaked key from `.env.docker.example`, removed dead `healthService.js`, polished 390px mobile layout/tabs/modals/chart margins/Esc menu close, **56/56** DB tests passing, Vite build & Compose config verified |
| **Bonus: Redis + BullMQ + Doctor Role** | Report Caching, Daily Reminders & Doctor Portal | Completed | Redis read-through cache + `SCAN` invalidation on reading changes, BullMQ scheduled daily reminder job (`< 4` readings), `UserRole` + `DoctorPatient` migration applied to `sweety_db` & `sweety_test_db`, `/api/doctor/*` RBAC APIs, `/doctor` UI portal, **56/56** live PostgreSQL + Redis tests passing |

## Module 1 Checklist

- [x] Initialize Git repository with `main` branch and `origin` remote
- [x] Create `client/`, `server/`, `docs/` folder structure
- [x] Configure React + Vite (JavaScript) and Tailwind CSS
- [x] Configure Node.js + Express (ES modules) and `nodemon`
- [x] Create `.env.example` files, local `.env` files, and root `.gitignore`
- [x] Configure CORS with credentials and Vite `/api` dev proxy
- [x] Implement `GET /api/health` endpoint
- [x] Create simple purple/lavender welcome screen connected to `/api/health`
- [x] Add root scripts (`concurrently`) to run frontend and backend together
- [x] Verify dependencies install, both servers run, and frontend communicates with `/api/health`

## Module 2 Checklist

- [x] Install compatible Prisma ORM (`prisma` + `@prisma/client` v6)
- [x] Configure `DATABASE_URL` in `server/src/config/env.js` and `server/.env.example`
- [x] Define `TimeSlot` enum, `User` model, and `Reading` model (`@db.Date`, composite unique key, composite index, cascade FK)
- [x] Validate schema and generate Prisma Client (`v6.19.3`)
- [x] Create initial migration SQL including `readings_value_range_check` (`CHECK (value >= 40 AND value <= 600)`)
- [x] Create singleton Prisma client helper (`server/src/config/prisma.js`) and DB verification script (`server/src/utils/checkDb.js`)
- [x] Remove unintended `sweety-glucose-tracker: file:..` self-reference from `server/package.json` and `client/package.json`
- [x] Start local `postgresql-x64-17` service, create `sweety_db`, set `DATABASE_URL` in `server/.env`
- [x] Run `npm.cmd run prisma:deploy` and `npm.cmd run db:check` to apply migration and verify live connectivity

## Module 3 Checklist

- [x] Install `bcrypt`, `jsonwebtoken`, `zod` (v4), `jest`, and `supertest`
- [x] Add `AppError`, `asyncHandler`, `constants`, `tokenBlacklist`, and `jwt` utilities
- [x] Add `validateMiddleware` (Zod), `authMiddleware` (HTTP-only cookie JWT + revocation + user check), and centralized `errorMiddleware`
- [x] Implement `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, and `GET /api/auth/me`
- [x] Normalize emails, require ≥8 char password, and enforce bcrypt 72-byte UTF-8 limit
- [x] Implement reliable logout with cookie clearing + server-side `jti` token revocation
- [x] Configure `JWT_SECRET`, `JWT_EXPIRES_IN`, `JWT_COOKIE_NAME`, `COOKIE_SAME_SITE`, `BCRYPT_SALT_ROUNDS` via env vars & `.env.example`
- [x] Add and pass 16 Jest + Supertest tests covering register, duplicate, password limits, login, invalid credentials, protected `/me`, expired/tampered tokens, deleted user, logout invalidation, and malformed JSON

## Module 4 Checklist

- [x] Protect all `/api/readings` routes with `authenticate` middleware
- [x] Implement `POST /api/readings`, `GET /api/readings`, `GET /api/readings/:id`, `PUT /api/readings/:id`, `DELETE /api/readings/:id`
- [x] Validate required integer `40–600` glucose value, real calendar dates, future dates (`APP_TIMEZONE`), and allowed time slots with exact error messages
- [x] Enforce unique slot per user per day and max 4 readings per user per day on both create and update
- [x] Protect against concurrent duplicate submissions using `prisma.$transaction` and `P2002` handling
- [x] Bind all operations strictly to `req.user.id` and ignore any client-supplied `userId`
- [x] Sort readings by `date` descending and slot order; support optional `?date=YYYY-MM-DD` filter
- [x] Add and pass 17 Jest + Supertest readings tests (33/33 total passing)

## Module 5 Checklist

- [x] Extend reusable integer-based date utilities (`parseDateParts`, `formatDateParts`, `isLeapYear`, `getDaysInMonth`, `getDailyDateRange`, `getMonthToDateRange`, `getPreviousMonthRange`)
- [x] Protect `/api/reports/*` routes with `authenticate` middleware and validate `?date=YYYY-MM-DD` (defaulting to today in `APP_TIMEZONE`)
- [x] Implement `GET /api/reports/daily`, `GET /api/reports/month-to-date`, and `GET /api/reports/monthly` using Prisma `aggregate` + `findMany`
- [x] Round average to 1 decimal place; return `count: 0`, `null` stats, `readings: []` when empty (never `NaN`)
- [x] Order daily readings by time slot; order MTD/monthly readings by date descending and slot order
- [x] Add and pass 12 report & date-range tests covering sample calculations, Jan→Dec rollover, leap/non-leap February, empty states, and validation (45/45 total passing)

## Module 6 Checklist

- [x] Ignore `.env.test` in root `.gitignore` and add `server/.env.test.example`
- [x] Configure isolated `server/.env.test` targeting `sweety_test_db` (gitignored)
- [x] Add `server/src/utils/setupTestDb.js` (`npm.cmd run test:setup`) to create & migrate `sweety_test_db`
- [x] Add `setupEnv.js` & `testDb.js` safety guards refusing to run against non-test databases
- [x] Update Jest config (`setupFiles`, `--runInBand`) and `npm test` / `test:setup` / `test:watch` scripts
- [x] Rewrite `auth.test.js`, `readings.test.js`, and `reports.test.js` as real PostgreSQL integration tests (incl. DB `CHECK 40..600` test & real `Promise.all` concurrent duplicate test)
- [x] Start `postgresql-x64-17`, run `npm.cmd run test:setup`, and run `npm.cmd test` against `sweety_test_db` (**42/42 passed**)

## Module 7 Checklist

- [x] Configure Sweety healthcare design tokens (`#7047EB`, `#5735C9`, `#F7F8FC`, `#FFFFFF`, `#202138`, `#74788D`, `#E8EAF2`, `#16A394`, `#DC5261`) and `Plus Jakarta Sans` typography
- [x] Create reusable components: `Button`, `Input`, `Select`, `DatePicker`, `Card`, `Modal`, `ConfirmDialog`, `Loader`, `EmptyState`, `ErrorMessage`, `StatCard`, `Navbar`, `ProtectedRoute`
- [x] Create responsive `DashboardLayout` with skip-to-content accessibility link and responsive mobile menu
- [x] Configure React Router routes (`/login`, `/register`, `/dashboard`, `/readings`, `/`, `*`) with temporary placeholder pages
- [x] Configure `react-hot-toast` matching Sweety design tokens
- [x] Confirm clean Vite production build (`dist/assets/index-ZlqPY8h9.css`, `dist/assets/index-dBwvRMCk.js`)

## Module 8 Checklist

- [x] Configure Axios response interceptor (`withCredentials: true`, 401 handler skipping auth endpoints)
- [x] Add `authService`, `errorUtils`, `validators` (incl. 72-byte UTF-8 check & confirm password), `AuthContext`, and `useAuth`
- [x] Build split-screen `AuthLayout` with purple gradient, Sweety branding, **"Small steps. A clearer picture."**, and original SVG illustration
- [x] Build `LoginPage` and `RegisterPage` with show/hide password toggles, field-level & server errors, loading/disabled submit states
- [x] Wire `ProtectedRoute` (restoring session via `GET /api/auth/me`), `PublicOnlyRoute` (redirecting logged-in users to `/dashboard`), and `DashboardLayout` logout flow
- [x] Verify zero `localStorage` / `sessionStorage` usage for tokens
- [x] Verify Vite production build (`dist/assets/index-Df8fVShu.js`, `dist/assets/index-BvKJke_5.css`)
- [ ] Run manual end-to-end check in browser once PostgreSQL 17 and both servers are running

## Module 9 Checklist

- [x] Create client `dateUtils.js`, `readingService.js`, `reportService.js`, and `validateReadingForm`
- [x] Extend `StatCard` with `variant="primary"` (purple Average card) and `tone="blue"` (Readings card)
- [x] Create reusable `ReadingModal` (add/edit with client + backend error mapping)
- [x] Build `DashboardPage` header ("Glucose overview", personalized subtitle, purple `+ Add reading` button)
- [x] Build segmented report tabs (`Daily`, `Month-to-date`, `Previous month`) and date selector (prev/next day, date picker, future dates disabled)
- [x] Display actual report date range and prevent stale data flashes with request sequence guard
- [x] Build 4 responsive stat cards + Glucose trend placeholder + 4 Daily reading slot rows (`Sunrise`, `Coffee`, `Sun`, `Moon`) with Add / Edit / Delete + `ConfirmDialog`
- [x] Verify Vite production build (`dist/assets/index-DEtzUHDX.js`, `dist/assets/index-DYT_2LBW.css`)
- [ ] Run manual check in browser with running PostgreSQL 17 and backend server
- [x] Add Light / Dark theme toggle (`ThemeContext`, `useTheme`, `ThemeToggle`, `:root.dark` tokens, FOUC prevention, Navbar & AuthLayout integration, themed toasts)

## Module 10 Checklist

- [x] Build reusable `ReadingForm` modal (`Date`, `Time slot`, `Glucose value (mg/dl)`, `Cancel`, `Save reading`)
- [x] Default to selected dashboard date, query occupied slots per chosen date, and auto-select an available slot
- [x] Show all 4 slots (marking already-logged ones), show full-day notice when 4/4 logged, disable future dates
- [x] Validate required integer `40–600`, display backend field & `409` conflict messages clearly
- [x] Prevent duplicate submissions via `submittingRef` + disabled loading button state
- [x] Reuse `ReadingForm` for edit mode (prepopulated, allows changing date/slot/value)
- [x] Upgrade `ReadingsPage` (Logbook) with live PostgreSQL list, date filter, desktop table + mobile rows, empty/loading/error states, and delete `ConfirmDialog`
- [x] Wire `ReadingForm` into `DashboardPage` so every add/edit/delete refreshes stats, reports, and reading lists
- [x] Verify Vite production build (`dist/assets/index-g7LQl5Ai.js`, `dist/assets/index-CbJbd85p.css`)
- [ ] Verify live CRUD persistence in browser with running PostgreSQL 17 and backend server

## Module 11 Checklist

- [x] Extend `GET /api/readings` with validated `page` (default `1`) and `limit` (default `20`, max `100`) and optional `date`
- [x] Implement SQL-level stable pagination sorting (`date DESC`, `slot ASC`, `id ASC`) and return `readings`, `currentPage`, `totalPages`, `totalReadings`, `hasNextPage`, `hasPreviousPage`
- [x] Upgrade `ReadingsPage` (Logbook) with responsive table/rows, date filter, Clear filter, Previous/Next controls, `"Page X of Y"`, `"Showing A–B of N"`, loading/empty states
- [x] Auto-step back to previous page after deleting the last entry on a page > 1
- [x] Add 4 backend pagination integration tests covering default limit 20, empty metadata, validation/max 100, and delete metadata update (**42/42 total passing on `sweety_test_db`**)
- [x] Verify Vite production build (`dist/assets/index-6SW9KqH4.js`, `dist/assets/index-tsZjOhe9.css`)

## Module 12 Checklist

- [x] Install `recharts` in `client/` (0 vulnerabilities)
- [x] Add `shiftDateString`, `getRollingSevenDayRange`, and `listDatesInRange` helpers in `server/src/utils/dateUtils.js`
- [x] Implement authenticated `GET /api/reports/trends?type=daily|month-to-date|monthly&date=YYYY-MM-DD` using Prisma `groupBy`
- [x] Emit `null` averages for missing calendar dates so charts display gaps instead of zeros
- [x] Build responsive, light/dark theme-aware `GlucoseTrendChart` (purple line, lavender gradient fill, circular points, dashed horizontal grid, formatted dates, `mg/dl` tooltip, empty state)
- [x] Integrate chart into `DashboardPage` with stale-data protection and auto-refresh on reading add/edit/delete
- [x] Add 3 trends integration tests (**45/45 total passing on `sweety_test_db`**)
- [x] Verify Vite production build (`dist/assets/index-DBI86aVE.js`, `dist/assets/index-Bl4A5FL-.css`)

## Module 14 Checklist

- [x] Create `server/Dockerfile`, `server/.dockerignore` (Node 22 Alpine, OpenSSL, non-root `node` user, safe `prisma migrate deploy`)
- [x] Create `client/Dockerfile`, `client/nginx.conf`, `client/.dockerignore` (multi-stage build, SPA fallback, `/api/` reverse proxy)
- [x] Create root `docker-compose.yml` (persistent `sweety_pgdata` volume, DB & backend health checks, `service_healthy` ordering, required secret guards)
- [x] Create `.env.docker.example` and optional `COOKIE_SECURE` env override (preserves non-Docker setup)
- [x] Add idempotent `server/prisma/seed.js` + `npm run seed` / `npm run prisma:seed` command (separate from startup)
- [x] Validate `docker compose --env-file .env.docker.example config --quiet` (exit code `0`) and backend tests (**45/45 passing**)
- [ ] Start Docker Desktop and verify `docker compose up --build`

## Module 15 Checklist

- [x] Security audit: scrubbed accidental Groq API key from `.env.docker.example` and verified zero leaks via `git grep`
- [x] Removed unused legacy `client/src/services/healthService.js`
- [x] Checked logs and browser storage (`localStorage` used strictly for `'sweety-theme'`, zero auth tokens)
- [x] Mobile `390px` & responsive polish: `DashboardLayout` overflow & bottom clearance, compact Dashboard segmented tabs, `GlucoseTrendChart` Y-axis margin, scrollable `Modal` on short viewports, wrap-safe pagination controls, `Escape` closing for mobile `Navbar` menu
- [x] Re-ran full PostgreSQL integration test suite (**52/52 passed**), production Vite build (**passed**), and `docker compose config` (**exit 0**)

## Bonus: Groq AI Health Assistant Checklist

- [x] Store `GROQ_API_KEY` strictly in gitignored `server/.env` (placeholders only in `.env.example`, `.env.docker.example`, and `docker-compose.yml`)
- [x] Build Zod-validated `/api/assistant/status` and `/api/assistant/chat` endpoints protected by `authenticate`
- [x] Add strict medical-safety system prompt (no diagnosis/prescriptions; advises urgent care for severe symptoms)
- [x] Add opt-in anonymous 7-day numeric summary context (no email, name, or user ID sent to Groq)
- [x] Build floating, responsive, Light/Dark theme-aware `AssistantWidget` (starter chips, safe bullet rendering, Esc close, Enter submit, char counter, error handling)
- [x] Add 6 assistant integration tests (**51/51 total passing on `sweety_test_db`**)

## Bonus: Redis Caching, BullMQ Reminders & Doctor Role Checklist

- [x] Install `ioredis` and `bullmq` in `server/`
- [x] Implement resilient Redis client (`server/src/config/redis.js`), read-through JSON cache, and `SCAN`-based per-user invalidation (`server/src/utils/cache.js`)
- [x] Cache all report and trend endpoints (`reportService.js`) and invalidate on create/update/delete (`readingService.js`)
- [x] Implement BullMQ scheduled daily reminder job (`server/src/jobs/reminderJob.js`) and CLI runner (`npm run jobs:reminders`)
- [x] Add `UserRole` (`PATIENT`, `DOCTOR`) and `DoctorPatient` model + migration `20261227010000_add_doctor_role` applied to both `sweety_db` and `sweety_test_db`
- [x] Add `requireRole` middleware, `/api/doctor/*` RBAC APIs (assign/list/unassign + read-only reports & trends), and demo doctor in `seed.js`
- [x] Add `DoctorDashboardPage` (`/doctor`), role selector on `RegisterPage`, Doctor nav link, and role-aware login redirects
- [x] Add `redis:7-alpine` service to `docker-compose.yml` and Redis/BullMQ env docs
- [x] Verify **56/56** integration tests passing against live PostgreSQL + Redis, live `jobs:reminders` run, Vite build, and Compose config

## Notes / Known Local Environment Issues

- On this machine, `helpwire` (PID `8128`) is already bound to TCP/UDP port `5000`, causing requests to `http://localhost:5000` to return `ECONNRESET` while it runs. Verification succeeded on `PORT=5001` with `VITE_PROXY_TARGET=http://localhost:5001`. Default `.env` / `.env.example` remain set to port `5000` as requested; stop HelpWire or switch `PORT`/`VITE_PROXY_TARGET` to `5001` locally to avoid the conflict.
- PowerShell execution policy blocks `npm.ps1` on this machine, so use `npm.cmd` in PowerShell (or run in Command Prompt / Git Bash).
