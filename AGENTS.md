# SafeAsset Chain Agent Guide

## Purpose
Build SafeAsset Chain as a centralized asset inspection and tracking platform during Phase 1B. This phase delivers a verified Express backend, SQLite via Prisma, a production-style React + Vite frontend, shared documentation, and automated tests without introducing blockchain functionality.

## Current Phase
Phase 1B: centralized backend plus professional React frontend.

## Architecture
- Root npm workspaces: `frontend/` and `backend/`
- Backend: Node.js, Express, Prisma, SQLite, JWT auth, validation, tests
- Frontend: React, Vite, Tailwind CSS, React Router, Axios, Recharts, React Hook Form, Vitest
- Docs: architecture, API, database, QA notes
- No blockchain code before Phase 2

## Folder Responsibilities
- `backend/`: API, database schema, seed data, auth, tests, backend validation and services
- `frontend/`: application shell, route views, auth context, API client, reusable components, frontend tests
- `docs/`: architecture, API, database, QA notes
- Root files: workspace orchestration, repo instructions, shared agent rules

## Coding Conventions
- Use JavaScript, not TypeScript, unless a file already requires otherwise
- Prefer small modules with clear responsibilities
- Validate request bodies and params
- Never return password hashes or sensitive error internals
- Keep response payloads consistent and JSON-based
- Use ASCII unless an existing file requires otherwise

## Commands Codex Must Run
- `npm.cmd install`
- `npx.cmd prisma generate`
- `npm.cmd run db:migrate`
- `npm.cmd run db:seed`
- `npm.cmd run lint`
- `npm.cmd run test`
- `npm.cmd run build`
- `npm.cmd run verify`

## Testing Requirements
- Maintain automated API coverage for auth, assets, inspections, permissions, and public lookup
- Maintain frontend coverage for authentication, protected routes, status rendering, asset states, inspection validation, and public passport rendering
- Run relevant tests after implementation changes
- Never report passing tests unless the commands were actually executed

## Phase Boundaries
- Do not implement blockchain functionality
- Do not install `ethers` or `web3`
- Do not create Solidity contracts
- Do not mention MetaMask in the application
- Do not create fake blockchain data
- Do not start Phase 2 work

## Security Requirements
- Hash passwords with bcrypt
- Use JWT auth middleware
- Restrict protected routes by role
- Use Helmet, CORS, logging, validation, and centralized error handling
- Keep secrets in environment variables and document safe defaults in `.env.example`

## UI Conventions
- Preserve the centralized-system framing
- Do not imply blockchain connectivity in the UI
- Prefer premium institutional styling with clear status semantics
- Keep status terms aligned with backend enums

## Definition Of Done
- Workspace commands work cross-platform on Windows through npm scripts
- Backend endpoints, migrations, seed data, validation, and tests are implemented
- Frontend routes, auth flow, dashboard, assets, inspections, users, and public passport are implemented
- Docs reflect the delivered Phase 1B architecture
- Lint, tests, builds, migration, seed, and root verification commands have been run successfully

## Working Rules
- Inspect existing code before changing it
- Preserve functioning modules and do not rewrite them without need
- Do not let two agents modify the same files concurrently
- Each agent must read this file before making changes
- Each agent must report files changed, commands run, tests executed, and unresolved issues
- Independently verify agent claims before final sign-off
