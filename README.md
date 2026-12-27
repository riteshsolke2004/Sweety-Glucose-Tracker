# Sweety – Blood Glucose Tracker

A full-stack web application where diabetes patients can register, log in, record blood glucose readings, manage their entries, and view daily, month-to-date, and monthly reports.

## Tech Stack

- **Frontend:** React.js (Vite, JavaScript), Tailwind CSS, React Router DOM, Axios, Lucide React, React Hot Toast, Recharts (optional)
- **Backend:** Node.js (ES Modules), Express.js, PostgreSQL, Prisma ORM, bcrypt, JWT (HTTP-only cookies), Zod, dotenv
- **Testing:** Jest + Supertest (backend), Vitest + React Testing Library (frontend, optional)

## Project Structure

```text
Sweety-Glucose-Tracker/
├── client/          # React + Vite frontend (port 5173)
├── server/          # Node.js + Express backend (port 5000)
├── docs/            # Additional project documentation
├── PROJECT_PROGRESS.md
├── README.md
└── package.json     # Root scripts to run both apps together
```

## Getting Started (Module 1)

### 1. Install Dependencies

```bash
npm run install:all
```

### 2. Environment Variables

Copy the example files if you have not already created `.env` files:

- `server/.env.example` → `server/.env`
- `client/.env.example` → `client/.env`

Never commit `.env` files to Git.

### 3. Run Development Servers

Start both the backend (port `5000`) and frontend (port `5173`) together:

```bash
npm run dev
```

Or run them individually:

```bash
npm run dev:server
npm run dev:client
```

### 4. Verify Health Check

- Backend health endpoint: `http://localhost:5000/api/health`
- Frontend welcome screen: `http://localhost:5173` (calls `/api/health` via Vite dev proxy)
