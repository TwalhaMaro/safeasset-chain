# SafeAsset Chain

SafeAsset Chain Phase 1C is a complete centralized safety-management application designed for later comparison with a blockchain-integrated version. It combines a local React + Vite frontend, an Express backend, Prisma, and SQLite to manage equipment records, inspections, role-based access, public asset passports, and a controlled tampering demonstration.

## Project Overview
- `frontend/`: React + Vite staff and public passport interface
- `backend/`: Express API, Prisma schema, SQLite persistence, auth, and seed data
- `docs/`: architecture, API, database, demo, comparison, and QA notes
- root workspace: npm workspaces and shared verification scripts

## Phase 1 Architecture
- Frontend: React 18, Vite, React Router, React Hook Form, Zod, Recharts
- Backend: Express 5, Prisma Client, JWT auth, role-based authorization
- Database: local SQLite database managed through Prisma
- Trust model: centralized institution-controlled database with no independent integrity verification

See:
- `docs/architecture.md`
- `docs/api.md`
- `docs/database.md`
- `docs/phase-1-demo.md`
- `docs/phase-comparison.md`

## Installation
1. Install workspace dependencies:
   - `npm install`
2. Review backend environment values:
   - `backend/.env.example`

## Environment Setup
The default backend environment file is `backend/.env` and should include:
- `PORT=4000`
- `DATABASE_URL="file:./dev.db"`
- `JWT_SECRET="development-secret"`
- `CORS_ORIGIN="http://localhost:5173,http://localhost:3000"`

In non-production local development, the backend also accepts `localhost` and `127.0.0.1` fallback ports so the Vite demo remains usable if the default port is occupied.

## Database Migration
- `npm run db:migrate`

## Seeding
- `npm run db:seed`

## Running
Start the backend:
- `npm run dev:backend`

Start the frontend:
- `npm run dev:frontend`

The root `npm run dev` command intentionally preserves the verified backend-only behavior.

Default endpoints:
- Backend API: `http://localhost:4000/api`
- Frontend app: `http://localhost:5173`

If Vite chooses a fallback local port, use the URL shown in the terminal output.

## Testing And Verification
- Run all tests: `npm run test`
- Run all linting: `npm run lint`
- Run production builds: `npm run build`
- Run the workspace quality gate: `npm run verify`

## Demonstration Credentials
- Administrator: `admin@safeasset.local` / `AdminPass123!`
- Technician: `technician@safeasset.local` / `TechPass123!`

## Tamper Demo Instructions
Reset and reseed the local demo database:
- `npm run demo:reset`

Tamper with one inspection directly in the SQLite-backed database:
- `npm run demo:tamper -- INSP-MED-004 SAFE`

This utility is educational and local-demo only. It is never exposed through the HTTP API or the application navigation.

## Troubleshooting
- If the frontend cannot reach the backend, confirm the backend is running on port `4000`.
- If `5173` is busy, open the fallback Vite URL shown in the terminal.
- If Prisma prompts for engine downloads or reset access, rerun the command with network access available.
- Prisma currently warns that `package.json#prisma` should migrate to a Prisma config file before Prisma 7.
- Dependency vulnerabilities reported by `npm install` should be handled in a separate maintenance pass rather than during the Phase 1 freeze.

## Current Phase Status
Phase 1C is the centralized version freeze:
- local React frontend
- Express backend
- SQLite persistence
- staff authentication and permissions
- inspection history and public passports
- centralized tampering demonstration for presentation use

Phase 2 is planned to add an independent integrity layer. It is not implemented in this repository state.
