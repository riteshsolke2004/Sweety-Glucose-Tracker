# Project Progress – Sweety Blood Glucose Tracker

## Module Status

| Module | Description | Status | Notes |
|---|---|---|---|
| **Module 1** | Project Initialization (Git, React + Vite, Tailwind, Express ESM, CORS, Proxy, Health API, Welcome UI) | Completed | Verified build, CORS, `/api/health`, and Vite proxy |
| **Module 2** | Database Schema, Prisma Setup & Seed | In Progress | Schema, client, migration SQL (`CHECK 40–600`), and `db:check` ready; awaiting local PostgreSQL 17 start & `DATABASE_URL` to run migration and verify live DB |
| **Module 3** | Backend Core & Authentication API | Pending | Register, login, logout, me, bcrypt, JWT HTTP-only cookies, tests |
| **Module 4** | Backend Readings CRUD API | Pending | Validation rules, ownership isolation, Jest + Supertest tests |
| **Module 5** | Backend Reports API | Pending | Daily, month-to-date, previous calendar month reports + tests |
| **Module 6** | Frontend Layout, Theme & Auth Integration | Pending | Design system, AuthContext, Login/Register, protected routes |
| **Module 7** | Frontend Readings Management | Pending | Add/edit/delete readings, client validation, loading/empty states |
| **Module 8** | Frontend Reports & Dashboard Integration | Pending | Live dashboard & report views with empty states |
| **Module 9 (Optional)** | Pagination & Interactive Charts | Pending | Server-side pagination & Recharts |
| **Module 10 (Optional)** | Frontend Testing | Pending | Vitest + React Testing Library |
| **Module 11 (Optional)** | Docker Compose & Final Docs | Pending | Containerized dev setup & final README polish |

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
- [ ] Start local `postgresql-x64-17` service, create `sweety_db`, set `DATABASE_URL` in `server/.env`
- [ ] Run `npm.cmd run prisma:deploy` and `npm.cmd run db:check` to apply migration and verify live connectivity

## Notes / Known Local Environment Issues

- On this machine, `helpwire` (PID `8128`) is already bound to TCP/UDP port `5000`, causing requests to `http://localhost:5000` to return `ECONNRESET` while it runs. Verification succeeded on `PORT=5001` with `VITE_PROXY_TARGET=http://localhost:5001`. Default `.env` / `.env.example` remain set to port `5000` as requested; stop HelpWire or switch `PORT`/`VITE_PROXY_TARGET` to `5001` locally to avoid the conflict.
- PowerShell execution policy blocks `npm.ps1` on this machine, so use `npm.cmd` in PowerShell (or run in Command Prompt / Git Bash).
