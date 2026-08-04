# SafeAsset Chain Agent Guide

## Purpose
Maintain SafeAsset Chain as a hybrid equipment inspection platform with a verified centralized application and a real Sepolia integrity layer.

## Current Phase
Phase 2C: verification experience, controlled demonstration mode, and final polish.

## Architecture
- Root npm workspaces: `frontend/` and `backend/`
- Backend: Node.js, Express, Prisma, SQLite, JWT auth, validation, tests
- Frontend: React, Vite, Tailwind CSS, React Router, Axios, Recharts, React Hook Form, Vitest
- Docs: architecture, API, database, QA notes
- Blockchain: deployed self-contained `SafeAssetRegistry` contract on Sepolia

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
- Preserve the deployed Sepolia contract and real MetaMask integration
- Do not deploy a replacement contract without explicit instruction
- Do not create fake transaction hashes or simulated chain success
- Keep the backend read-only with respect to blockchain signing
- Never store private keys

## Security Requirements
- Hash passwords with bcrypt
- Use JWT auth middleware
- Restrict protected routes by role
- Use Helmet, CORS, logging, validation, and centralized error handling
- Keep secrets in environment variables and document safe defaults in `.env.example`

## UI Conventions
- Preserve clear separation between operational status and blockchain integrity
- Do not imply that `CONFIRMED` automatically means `VERIFIED`
- Prefer premium institutional styling with clear status semantics
- Keep status terms aligned with backend enums

## Definition Of Done
- Workspace commands work cross-platform on Windows through npm scripts
- Backend endpoints, migrations, seed data, validation, and tests are implemented
- Frontend routes, auth flow, dashboard, assets, inspections, users, and public passport are implemented
- Docs reflect the delivered Phase 2C architecture and demonstration workflow
- Lint, tests, builds, migration, seed, and root verification commands have been run successfully

## Working Rules
- Inspect existing code before changing it
- Preserve functioning modules and do not rewrite them without need
- Do not let two agents modify the same files concurrently
- Each agent must read this file before making changes
- Each agent must report files changed, commands run, tests executed, and unresolved issues
- Independently verify agent claims before final sign-off
