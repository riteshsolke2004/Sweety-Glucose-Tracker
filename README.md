<div align="center">

<img src="https://img.shields.io/badge/SWEETY-Blood%20Glucose%20Tracker-7047EB?style=for-the-badge&logo=heart&logoColor=white" alt="Sweety" />

# 💜 Sweety — Blood Glucose Tracker
 
### Small steps. A clearer picture.

**A full-stack glucose tracking platform connecting daily health records, meaningful analytics, AI-powered education and doctor collaboration.**

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Explore%20Sweety-7047EB?style=for-the-badge&logo=vercel)](https://sweety-glucose-tracker-two.vercel.app/)
[![API](https://img.shields.io/badge/API-Health%20Check-009688?style=for-the-badge&logo=render)](https://sweety-glucose-tracker-1.onrender.com/api/health)
[![GitHub](https://img.shields.io/badge/GitHub-Source%20Code-181717?style=for-the-badge&logo=github)](https://github.com/riteshsolke2004/Sweety-glucose--Tracker)

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black) ![Node](https://img.shields.io/badge/Node.js-22-339933?logo=nodedotjs&logoColor=white) ![PostgreSQL](https://img.shields.io/badge/PostgreSQL-17-4169E1?logo=postgresql&logoColor=white) ![Tests](https://img.shields.io/badge/Reported%20tests-56%20passed-2EA44F?logo=jest)

[Features](#-key-features) · [Screenshots](#-application-showcase) · [Architecture](#-system-architecture) · [Installation](#-local-setup--installation) · [API](#-api-overview)

<img src="docs/screenshots/01-landing.webp" alt="Sweety landing page" width="100%" />

</div>

---

## 🎯 Problem statement

People managing diabetes often record glucose readings in notebooks, spreadsheets or disconnected applications. This makes it difficult to maintain consistent records, compare readings across meals, identify historical patterns and communicate progress to a care team.

## 💡 Proposed solution

Sweety brings these workflows into a single responsive application. Patients can record four daily meal-slot readings, review aggregated reports, maintain a searchable history and access general health education. Assigned doctors can review patient reports without modifying readings.

| Challenge | Sweety's approach |
|---|---|
| Fragmented daily records | Structured meal-slot logbook with duplicate protection |
| Difficult trend interpretation | Interactive charts and daily/monthly summaries |
| Inconsistent tracking | Scheduled reminder job for incomplete daily logs |
| Limited doctor visibility | Dedicated read-only doctor portal |
| General glucose questions | Groq-powered educational assistant with optional numeric context |

> [!NOTE]
> Sweety is a tracking and educational application, not a diagnostic or treatment tool. The current doctor assignment flow is designed for demonstration; verified doctor identities and patient consent are future improvements.

## 🌐 Live Demo
 
| Service | URL |
|---|---|
| **Frontend (Vercel)** | [https://sweety-glucose-tracker-two.vercel.app/](https://sweety-glucose-tracker-two.vercel.app/) |
| **Backend API (Render)** | [https://sweety-glucose-tracker-1.onrender.com/](https://sweety-glucose-tracker-1.onrender.com/) |
| **API Health Check** | [https://sweety-glucose-tracker-1.onrender.com/api/health](https://sweety-glucose-tracker-1.onrender.com/api/health) |
| **GitHub Repository** | [https://github.com/riteshsolke2004/Sweety-glucose--Tracker](https://github.com/riteshsolke2004/Sweety-glucose--Tracker) |

> *Note: Render's free tier spins down after inactivity; the first API request after idle time may take ~30–50 seconds to wake up.*

---

## 🔑 Demo login accounts

Open the [live application](https://sweety-glucose-tracker-two.vercel.app/) and sign in using the supplied demonstration accounts.

| Account | Role | Email | Password |
|---|---|---|---|
| Ritesh | Patient | `riteshsolke12@gmail.com` | `Ritesh@123` |
| Aarav | Patient | `aarav@gmail.com` | `Aarav@gmail.com` |
| Dr. ABC | Doctor | `abc@gmail.com` | `ABC@gmail.com` |

> [!WARNING]
> Publish these credentials only if these are disposable, intentionally public demo accounts containing synthetic data. Never reuse these passwords elsewhere or expose real patient records. Account availability has not been independently verified.

---

## 🚀 Key Features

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

## 📸 Application Showcase

## 🎬 Project Demo Video

Watch the complete walkthrough of **Sweety – Blood Glucose Tracker**, showcasing its patient dashboard, glucose tracking, interactive reports, AI health assistant, and doctor portal.

https://github.com/user-attachments/assets/41539c01-0ce8-4eef-9f5f-709837aeec5b

### 🚀 Experience It Yourself

[![Live Demo](https://img.shields.io/badge/Live_Demo-Visit_Application-7C3AED?style=for-the-badge&logo=vercel)](https://sweety-glucose-tracker-two.vercel.app/)

Explore the interface through the screenshots below.

### 01. Landing Page

Responsive hero carousel and dashboard navigation.

<img src="docs/screenshots/01-landing.webp" alt="Landing Page" width="100%" />

### 02. Features Overview

Six core capabilities presented in an accessible card layout.

<img src="docs/screenshots/02-features.webp" alt="Features Overview" width="100%" />

### 03. Doctor Portal

Assigned patient selection and read-only report summaries.

<img src="docs/screenshots/03-doctor-portal.webp" alt="Doctor Portal" width="100%" />

### 04. Doctor Report & Trends

Daily statistics, trend visualization and meal-slot breakdown.

<img src="docs/screenshots/04-doctor-report.webp" alt="Doctor Report & Trends" width="100%" />

### 05. Account Registration

Patient or doctor registration with password confirmation.

<img src="docs/screenshots/05-registration.webp" alt="Account Registration" width="100%" />

### 06. Patient Dashboard

Glucose summaries, date filters, trends and reading management.

<img src="docs/screenshots/06-patient-dashboard.webp" alt="Patient Dashboard" width="100%" />

### 07. Glucose Logbook

Historical readings with date filtering, editing and deletion.

<img src="docs/screenshots/07-logbook.webp" alt="Glucose Logbook" width="100%" />

### 08. Sweety AI Health Assistant

Educational chat with optional seven-day summary context.

<img src="docs/screenshots/08-ai-assistant.webp" alt="Sweety AI Health Assistant" width="100%" />

---

## 🛠️ Tech Stack

<div align="center">

![React](https://img.shields.io/badge/React-087EA4?style=for-the-badge&logo=react&logoColor=white) ![Vite](https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white) ![Tailwind](https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white) ![Express](https://img.shields.io/badge/Express-333333?style=for-the-badge&logo=express&logoColor=white) ![Prisma](https://img.shields.io/badge/Prisma-2D3748?style=for-the-badge&logo=prisma&logoColor=white) ![Redis](https://img.shields.io/badge/Redis-DC382D?style=for-the-badge&logo=redis&logoColor=white) ![Docker](https://img.shields.io/badge/Docker-2496ED?style=for-the-badge&logo=docker&logoColor=white) ![Jest](https://img.shields.io/badge/Jest-C21325?style=for-the-badge&logo=jest&logoColor=white) ![Vercel](https://img.shields.io/badge/Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white) ![Render](https://img.shields.io/badge/Render-555555?style=for-the-badge&logo=render&logoColor=white)

</div>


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

## 🏗️ System Architecture

```mermaid
flowchart TD
    P[Patient] --> UI[React and Vite frontend]
    D[Doctor] --> UI
    UI -->|HTTPS / cookie authentication| API[Express REST API]
    API --> MW[Authentication / RBAC / Zod validation]
    MW --> S[Business services]
    S --> ORM[Prisma ORM]
    ORM --> DB[(PostgreSQL)]
    S --> C[(Redis report cache)]
    S --> AI[Groq AI API]
    Q[BullMQ reminder worker] --> C
    Q --> DB
```

**Request lifecycle:** The frontend sends authenticated requests to Express. Middleware checks identity, role and input before services access PostgreSQL through Prisma. Report requests may use Redis; reading mutations invalidate cached reports. BullMQ processes scheduled reminder jobs, while the AI service sends educational chat requests to Groq.

## 🔐 Security and data integrity

| Control | Implementation |
|---|---|
| Authentication | HTTP-only JWT cookies, bcrypt password hashing |
| Authorization | Patient ownership checks and doctor role restrictions |
| Validation | Frontend, Zod and database constraints |
| Concurrent writes | Unique user/date/slot constraint and duplicate error handling |
| Logout | In-memory token revocation (single-instance limitation) |
| AI privacy | Optional seven-day numeric summary without name, email or ID |
| Report accuracy | Missing readings remain gaps; empty statistics remain null |

## 📂 Project Structure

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

## ⚙️ Local Setup & Installation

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
npm --prefix server run seed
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

## 🧪 Running Automated Tests

Backend tests run **Jest + Supertest** against an isolated PostgreSQL test database (`sweety_test_db`). Safety guards in `tests/helpers/setupEnv.js` and `tests/helpers/testDb.js` refuse to run or truncate any database whose name does not contain `test`.

```bash
cd server

# One-time: create & migrate isolated sweety_test_db
npm run test:setup

# Run all 5 integration test suites sequentially
npm test
```

Latest run reported in the original project documentation (not independently rerun): **5 / 5 test suites, 56 / 56 tests passed** covering authentication & logout revocation, reading CRUD & business rules, PostgreSQL `CHECK` constraint (`23514`), concurrent duplicate submissions (`Promise.all`), pagination, reports & edge cases (Jan → Dec, leap Feb 29, rounding), trends API, Groq AI assistant (validation/privacy/error handling), Redis caching & invalidation, BullMQ reminder job processor, and Doctor role RBAC.

---

## 🐳 Running with Docker Compose

```bash
cp .env.docker.example .env
# Fill in POSTGRES_PASSWORD and JWT_SECRET inside .env

docker compose up --build

# Optional: seed demo data inside the running backend container
docker compose exec backend npm run seed
```
Docker Compose starts **PostgreSQL 17**, **Redis 7**, **Express backend** (with safe `prisma migrate deploy`), and **React frontend** (served by Nginx with `/api/` reverse proxy).

---

## 📡 API Overview

| Group | Endpoints |
|---|---|
| **Health** | `GET /`, `GET /api/health` |
| **Auth** | `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me` |
| **Readings** | `POST /api/readings`, `GET /api/readings?page=1&limit=20&date=YYYY-MM-DD`, `GET /api/readings/:id`, `PUT /api/readings/:id`, `DELETE /api/readings/:id` |
| **Reports** | `GET /api/reports/daily?date=...`, `GET /api/reports/month-to-date?date=...`, `GET /api/reports/monthly?date=...`, `GET /api/reports/trends?type=...&date=...` |
| **Doctor (RBAC)** | `GET /api/doctor/patients`, `POST /api/doctor/patients/assign`, `DELETE /api/doctor/patients/:patientId`, `GET /api/doctor/patients/:patientId/reports/{daily,month-to-date,monthly,trends}` |
| **AI Assistant** | `GET /api/assistant/status`, `POST /api/assistant/chat` |

---

## 🔮 Notes: Assumptions & Future Improvements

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

---

## 👨‍💻 Developer

**Ritesh Solke** — Full-stack developer

[![GitHub](https://img.shields.io/badge/GitHub-riteshsolke2004-181717?style=for-the-badge&logo=github)](https://github.com/riteshsolke2004)

<div align="center">

**Built to make everyday glucose tracking simpler.**

If you find this project useful, consider giving the repository a ⭐.

[Back to top](#-sweety--blood-glucose-tracker)

</div>
