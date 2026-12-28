# Sweety – Blood Glucose Tracker

A full-stack healthcare web application where diabetes patients can register, log in, record and manage daily blood glucose readings, view daily/month-to-date/monthly reports and interactive trend charts, ask general health education questions via an AI assistant, and optionally share read-only reports with assigned doctors.

---

## Live Demo

| Service | URL |
|---|---|
| **Frontend (Vercel)** | [https://sweety-glucose-tracker-two.vercel.app/](https://sweety-glucose-tracker-two.vercel.app/) |
| **Backend API (Render)** | [https://sweety-glucose-tracker-1.onrender.com/](https://sweety-glucose-tracker-1.onrender.com/) |
| **API Health Check** | [https://sweety-glucose-tracker-1.onrender.com/api/health](https://sweety-glucose-tracker-1.onrender.com/api/health) |
| **GitHub Repository** | [https://github.com/riteshsolke2004/Sweety-glucose--Tracker](https://github.com/riteshsolke2004/Sweety-glucose--Tracker) |

> *Note: Render's free tier spins down after inactivity; the first API request after idle time may take ~30–50 seconds to wake up.*

---

## Key Features

### Core Features
- **Landing Page:** Full-screen hero section with auto-sliding image carousel, features overview, Light/Dark theme toggle, and auth-aware navigation (**Login / Sign up** when logged out, **Go to Dashboard** when logged in).
- **Authentication & Authorization:** Register (`PATIENT` or `DOCTOR`), login, logout, and session persistence via `GET /api/auth/me`. Passwords hashed with `bcrypt` (respecting the 72-byte UTF-8 limit); JWTs stored exclusively in **HTTP-only cookies** (never `localStorage`) with server-side `jti` token revocation on logout.
- **Blood Glucose Readings (CRUD):** Add, view, edit, and delete readings strictly isolated to the authenticated user (`404` on other users' IDs).
  - Allowed slots: `MORNING_FASTING`, `AFTER_BREAKFAST`, `AFTER_LUNCH`, `AFTER_DINNER`
  - Three-layer validation (Frontend, Backend Zod, PostgreSQL constraints):
    - Required whole number between **40 and 600 mg/dl** (`CHECK` constraint in DB)
    - One reading per slot per user per day (unique index + transaction + `P2002` handling)
    - Maximum **4 readings per user per day**
    - Real calendar date validation and future dates forbidden (`APP_TIMEZONE`)
- **Reports:** Daily (selected date + ordered slot list), Month-to-date (`1st` through selected date), and Previous month (handles Jan → Dec rollovers and leap-year Feb 29). Shows highest, lowest, average rounded to **1 decimal place**, and count, with safe empty states (`count: 0`, `null` stats, never `NaN`).
- **Paginated Logbook (`/readings`):** Server-side SQL pagination (`page`, `limit`, max `100`, stable enum sorting), optional date filter, automatic step-back when deleting the last item on a page, and confirmation dialog on delete.
- **Interactive Trend Charts:** Responsive **Recharts** area/line chart showing 7-day rolling averages (Daily tab), month-to-date daily averages, and previous month daily averages, with `mg/dl` tooltips and true gaps for missing days (never plotted as zero).
- **Light / Dark Theme Toggle:** CSS design tokens with pre-paint flash prevention and persistent UI theme preference.

### Additional Enhancements
- **Redis Report Caching:** Read-through caching for all report & trend endpoints with non-blocking `SCAN`-based per-user invalidation on every create, update, and delete. Gracefully falls back to PostgreSQL when Redis is disabled or unavailable.
- **BullMQ Daily Reminder Job:** Scheduled repeatable cron job (`REMINDER_CRON`, default `0 20 * * *`) plus standalone CLI script (`npm run jobs:reminders`) logging reminders for patients with fewer than 4 readings for the day. Automatically checks Redis version (`>= 5.0.0`) on startup.
- **Doctor Role & Portal (`/doctor`):** Role-based access control (`UserRole`, `DoctorPatient` table). Doctors register/log in straight to a dedicated **Patients** portal where they can assign/remove patients by email and inspect read-only reports & trend charts (personal Overview/Logbook views are hidden for doctor accounts).
- **Sweety AI Health Assistant:** Authenticated floating chat widget powered by the **Groq API** (`openai/gpt-oss-120b`) with medical-safety guardrails, opt-in anonymous 7-day numeric summary context (no email/name/ID sent), starter prompts, multi-turn history handling, and safe React text rendering (zero `dangerouslySetInnerHTML`).
- **Docker Support:** `Dockerfile`s for frontend (Nginx SPA + `/api/` reverse proxy) and backend, plus `docker-compose.yml` with PostgreSQL 17, Redis 7, health checks, and persistent volumes.

---

## Tech Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 19, Vite 6 (JavaScript), Tailwind CSS v4, React Router DOM v7, Axios, Recharts, Lucide React, React Hot Toast |
| **Backend** | Node.js 22 (ES Modules), Express 4, Zod v4, bcrypt, jsonwebtoken, cookie-parser, cors, dotenv |
| **Database & ORM** | PostgreSQL 17, Prisma ORM v6 |
| **Caching & Jobs** | Redis (`ioredis`), BullMQ |
| **AI Assistant** | Groq Chat Completions API (`openai/gpt-oss-120b`) via native `fetch` |
| **Testing** | Jest 30 + Supertest (isolated PostgreSQL test DB + Redis) |
| **Deployment & DevOps** | Vercel (Frontend), Render (Backend), Docker & Docker Compose, Nginx |

---

## Project Structure

```text
Sweety-Glucose-Tracker/
├── client/
│   ├── src/
│   │   ├── assets/          # Bundled hero carousel images
│   │   ├── components/      # Reusable UI (Button, Input, Modal, ReadingForm, GlucoseTrendChart, AssistantWidget, Navbar, ...)
│   │   ├── context/         # AuthContext, ThemeContext
│   │   ├── hooks/           # useAuth, useTheme
│   │   ├── layouts/         # AuthLayout, DashboardLayout
│   │   ├── pages/           # LandingPage, LoginPage, RegisterPage, DashboardPage, ReadingsPage, DoctorDashboardPage, NotFoundPage
│   │   ├── routes/          # AppRoutes, PublicOnlyRoute
│   │   ├── services/        # api (Axios), authService, readingService, reportService, doctorService, assistantService
│   │   └── utils/           # cn, constants, dateUtils, errorUtils, validators
│   ├── Dockerfile
│   ├── nginx.conf
│   ├── vercel.json          # SPA rewrite fallback for Vercel
│   └── .env.example
├── server/
│   ├── prisma/
│   │   ├── migrations/      # Init + CHECK (40..600) + UserRole/DoctorPatient migrations
│   │   ├── schema.prisma
│   │   └── seed.js          # Idempotent demo patient + readings + assigned demo doctor
│   ├── src/
│   │   ├── config/          # env, prisma, redis
│   │   ├── controllers/     # health, auth, reading, report, doctor, assistant
│   │   ├── jobs/            # BullMQ daily reminder scheduler & processor
│   │   ├── middleware/      # authMiddleware (+ requireRole), validateMiddleware, errorMiddleware
│   │   ├── routes/          # Express route modules
│   │   ├── services/        # Business logic & Prisma/Redis/Groq calls
│   │   ├── utils/           # AppError, asyncHandler, cache, constants, dateUtils, jwt, tokenBlacklist, CLI scripts
│   │   ├── validators/      # Zod request validation schemas
│   │   ├── app.js           # Express app (exported for Supertest)
│   │   └── server.js        # Server entrypoint + BullMQ lifecycle + graceful shutdown
│   ├── tests/               # Jest + Supertest integration tests (isolated sweety_test_db)
│   ├── Dockerfile
│   ├── jest.config.js
│   ├── .env.example
│   └── .env.test.example
├── .env.docker.example
├── docker-compose.yml
├── PROJECT_PROGRESS.md
└── README.md
```

---

## Local Setup & Installation

### Prerequisites
- **Node.js** `>= 20` (developed on `v22.22.2`)
- **PostgreSQL** `>= 15` (developed on PostgreSQL 17)
- **Redis** *(optional — caching works on Redis 3+, BullMQ scheduled jobs require Redis `>= 5.0`)*

### 1. Clone & Install Dependencies
```bash
git clone https://github.com/riteshsolke2004/Sweety-glucose--Tracker.git
cd Sweety-glucose--Tracker

npm install
cd server && npm install
cd ../client && npm install
cd ..
```
*(Windows PowerShell note: if `npm.ps1` is blocked by execution policy, use `npm.cmd` instead of `npm`.)*

### 2. Configure Environment Variables
Copy the example files (never commit real `.env` files):

```bash
cp server/.env.example server/.env
cp server/.env.test.example server/.env.test
cp client/.env.example client/.env
```

Update `server/.env` with your local PostgreSQL `DATABASE_URL` and a strong `JWT_SECRET`:
```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

| File | Variable | Purpose |
|---|---|---|
| `server/.env` | `NODE_ENV`, `PORT`, `CLIENT_URL` | Runtime mode, backend port (`5000`), allowed CORS origin (`http://localhost:5173`) |
| `server/.env` | `DATABASE_URL` | PostgreSQL connection string for Prisma |
| `server/.env` | `JWT_SECRET`, `JWT_EXPIRES_IN`, `JWT_COOKIE_NAME` | JWT signing secret, expiry (`7d`), cookie name (`sweety_token`) |
| `server/.env` | `COOKIE_SAME_SITE`, `COOKIE_SECURE` | Cookie policy (`lax`/`false` local HTTP; `none`/`true` cross-origin HTTPS) |
| `server/.env` | `BCRYPT_SALT_ROUNDS`, `APP_TIMEZONE` | Password hash cost (`10`) and date validation timezone (`Asia/Kolkata`) |
| `server/.env` | `GROQ_API_KEY`, `GROQ_MODEL` | Optional Groq AI assistant credentials (`openai/gpt-oss-120b`) |
| `server/.env` | `REDIS_ENABLED`, `REDIS_URL`, `REPORT_CACHE_TTL_SECONDS` | Redis report caching config (`300s` TTL) |
| `server/.env` | `BULLMQ_ENABLED`, `REMINDER_CRON` | BullMQ daily reminder schedule (`0 20 * * *`) |
| `server/.env` | `SEED_DEMO_*`, `SEED_DOCTOR_*` | Optional demo account overrides for `npm run seed` |
| `server/.env.test` | `TEST_DATABASE_URL` | Isolated test DB URL (must contain `test` in DB name, e.g. `sweety_test_db`) |
| `client/.env` | `VITE_API_BASE_URL`, `VITE_PROXY_TARGET` | API base path (`/api` in dev, Render URL in prod) and Vite dev proxy target |

### 3. Set Up the Database & Apply Migrations
Create an empty PostgreSQL database named `sweety_db`, then:

```bash
cd server
npm run prisma:deploy
npm run db:check
```
This creates `users`, `readings`, `doctor_patients`, enums (`TimeSlot`, `UserRole`), unique indexes, foreign keys, and the `CHECK ("value" >= 40 AND "value" <= 600)` constraint.

### 4. Seed Demo Data (Optional)
Run the idempotent seed script to populate a demo patient (21 days of realistic readings, including 2 intentional gap days for chart visualization), plus a demo doctor already assigned to that patient:

```bash
cd server
npm run seed
```

Default local demo accounts (override via `SEED_*` env vars before running):
- **Patient:** `demo@sweety.local` / `DemoPass123!`
- **Doctor:** `doctor@sweety.local` / `DoctorPass123!`

*(Never use default demo passwords in production deployments.)*

### 5. Run Server & Client
From the repository root, run both together:
```bash
npm run dev
```
- **Frontend:** `http://localhost:5173`
- **Backend API:** `http://localhost:5000` (if port `5000` is occupied locally, set `PORT=5001` in `server/.env` and `VITE_PROXY_TARGET=http://localhost:5001` in `client/.env`)
- **Prisma Studio (optional DB viewer):** `cd server && npm run prisma:studio`
- **Run Daily Reminder Job manually:** `cd server && npm run jobs:reminders`

---

## Running Automated Tests

Backend tests run **Jest + Supertest** against an isolated PostgreSQL test database (`sweety_test_db`). Safety guards in `tests/helpers/setupEnv.js` and `tests/helpers/testDb.js` refuse to run or truncate any database whose name does not contain `test`.

```bash
cd server

# One-time: create & migrate isolated sweety_test_db
npm run test:setup

# Run all 5 integration test suites sequentially
npm test
```

Latest verified run: **5 / 5 test suites, 56 / 56 tests passed** covering authentication & logout revocation, reading CRUD & business rules, PostgreSQL `CHECK` constraint (`23514`), concurrent duplicate submissions (`Promise.all`), pagination, reports & edge cases (Jan → Dec, leap Feb 29, rounding), trends API, Groq AI assistant (validation/privacy/error handling), Redis caching & invalidation, BullMQ reminder job processor, and Doctor role RBAC.

---

## Running with Docker Compose

```bash
cp .env.docker.example .env
# Fill in POSTGRES_PASSWORD and JWT_SECRET inside .env

docker compose up --build

# Optional: seed demo data inside the running backend container
docker compose exec backend npm run seed
```
Docker Compose starts **PostgreSQL 17**, **Redis 7**, **Express backend** (with safe `prisma migrate deploy`), and **React frontend** (served by Nginx with `/api/` reverse proxy).

---

## API Overview

| Group | Endpoints |
|---|---|
| **Health** | `GET /`, `GET /api/health` |
| **Auth** | `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me` |
| **Readings** | `POST /api/readings`, `GET /api/readings?page=1&limit=20&date=YYYY-MM-DD`, `GET /api/readings/:id`, `PUT /api/readings/:id`, `DELETE /api/readings/:id` |
| **Reports** | `GET /api/reports/daily?date=...`, `GET /api/reports/month-to-date?date=...`, `GET /api/reports/monthly?date=...`, `GET /api/reports/trends?type=...&date=...` |
| **Doctor (RBAC)** | `GET /api/doctor/patients`, `POST /api/doctor/patients/assign`, `DELETE /api/doctor/patients/:patientId`, `GET /api/doctor/patients/:patientId/reports/{daily,month-to-date,monthly,trends}` |
| **AI Assistant** | `GET /api/assistant/status`, `POST /api/assistant/chat` |

---

## Screenshots & Demo Recording

Add your screenshots or a 2–3 minute walkthrough video link in `docs/` and embed them here:

- Landing Page (Hero Carousel, Features, Light & Dark themes)
- Patient Overview Dashboard & Recharts Trend Chart
- Paginated Logbook & Add/Edit Reading Modal
- Doctor Portal (Assigned Patients & Read-only Reports)
- Sweety AI Health Assistant

---

## Notes: Assumptions & Future Improvements

### Assumptions
- **Glucose units:** All readings are recorded and reported in **mg/dl** as whole integers (`40–600`).
- **Date handling:** Calendar dates are stored in PostgreSQL as `DATE` (`@db.Date`) and exchanged as `YYYY-MM-DD` strings to avoid UTC/timezone off-by-one shifts. "Today" and future-date checks use `APP_TIMEZONE` (default `Asia/Kolkata`).
- **Doctor assignment:** For easy assessment/demo purposes, users can select `Patient` or `Doctor` during registration, and doctors assign patients by email. Patients remain strictly isolated from each other and from `/api/doctor/*`.
- **Single-instance logout revocation:** `tokenBlacklist.js` stores revoked `jti` claims in memory (works seamlessly for single-instance hosting; resets on restart).
- **Redis & BullMQ fallback:** Report caching works on Redis 3+, while BullMQ v5 requires Redis `>= 5.0` (automatically skipped with a single warning on legacy Windows Redis 3.0.504). In deployments without Redis (e.g., free Render tier), setting `REDIS_ENABLED=false` and `BULLMQ_ENABLED=false` falls back cleanly to PostgreSQL.
- **Medical disclaimer:** The app and AI assistant provide tracking and general educational information only — no medical diagnosis, prescriptions, or treatment advice.

### What I Would Improve With More Time
- **Frontend automated tests:** Add Vitest + React Testing Library coverage for forms, auth redirects, dashboard switching, and pagination edge cases.
- **Shared token revocation store:** Move the `jti` blacklist from in-memory to Redis (with TTL matching remaining JWT expiry) for horizontal multi-instance scaling.
- **Doctor invitation & patient consent workflow:** Require patient approval before a doctor can view their readings, and restrict public `DOCTOR` signup behind admin verification.
- **Real notification delivery:** Extend the BullMQ reminder worker to send email/push notifications (e.g., Resend/FCM) instead of structured log output.
- **CSV / PDF report export:** Allow patients and doctors to download clean printable monthly reports for clinic visits.
- **Rate limiting & bundle splitting:** Add `express-rate-limit` on `/api/auth/*` and `/api/assistant/chat`, plus route-level `React.lazy()` code splitting to shrink the main Vite bundle below 500 kB.
