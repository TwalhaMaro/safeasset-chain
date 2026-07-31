# SafeAsset Chain Architecture

## Scope
SafeAsset Chain remains a centralized system throughout Phase 1. The backend is the system of record, while the Phase 1C frontend provides the staff and public user experience through HTTP integration only.

## Monorepo Layout
```text
safeasset-chain/
|-- backend/
|-- frontend/
|-- docs/
|-- AGENTS.md
|-- package.json
|-- README.md
`-- .gitignore
```

## Repository State On July 31, 2026
- `backend/` is implemented and verified with lint, test, build, migration, and seed commands
- `frontend/` is a working React + Vite application with `frontend/index.html` at the Vite root
- `docs/` reflects the delivered Phase 1C centralized architecture, demonstration flow, and QA status

## Phase 1 Responsibilities
- `backend/`: Express API, Prisma schema, SQLite database, auth, validation, seed data, automated tests
- `frontend/`: React + Vite routes, app shell, auth context, Axios client, reusable UI components, and frontend tests
- `docs/`: architecture, API, database, and QA notes
- root workspace: npm workspaces and shared scripts

## System Design
- Phase 1 uses the backend as the only system of record
- SQLite is the only database for this phase
- Prisma owns schema management, migrations, and seed execution
- Express exposes JSON endpoints under `/api`
- Authentication uses JWT bearer tokens
- Authorization is role-based and enforced server-side
- Validation, error handling, security middleware, and audit logging remain backend concerns

## Frontend Architecture
- Runtime: React + Vite
- Styling: Tailwind CSS with a shared institutional design language
- Routing: React Router
- Data access: Axios with JWT injection and 401 session-expiry handling
- Forms: React Hook Form with Zod validation where needed
- Charts: Recharts
- QR: `qrcode.react`
- Tests: Vitest + React Testing Library

## Implemented Routes
- `/login`
- `/dashboard`
- `/assets`
- `/assets/new`
- `/assets/:id`
- `/assets/:id/edit`
- `/assets/:id/inspect`
- `/inspections`
- `/inspections/:id`
- `/users`
- `/passport/:assetCode`
- `/unauthorised`
- `/*`

## Frontend Shell
- Desktop sidebar
- Responsive mobile navigation
- Header with page title
- Profile menu with role badge and logout action
- Notification affordance
- Breadcrumb area
- Centralized-system notice banner

## Shared Frontend-Backend Conventions
- Base path: `/api`
- JSON response envelope:
  - success: `{ "success": true, "data": ... }`
  - error: `{ "success": false, "error": { "message": "...", "code": "..." } }`
- Status terms map directly to backend enums:
  - asset status: `SAFE`, `WARNING`, `UNSAFE`, `OVERDUE`, `DECOMMISSIONED`
  - inspection condition: `SAFE`, `WARNING`, `UNSAFE`, `OVERDUE`
- Public passport pages present institution-managed database records only
- Root workspace scripts remain stable while frontend implementation evolves

## Roles
- `ADMIN`: manage assets, inspections, users, dashboard data, and activity visibility
- `TECHNICIAN`: view assets, record inspections, and access allowed dashboard and history views
- public users: access only the public asset passport endpoint

## Core Business Flows
1. A staff user authenticates and receives a JWT.
2. Authorized users create and maintain asset records.
3. Technicians and admins record inspections against active, non-decommissioned assets.
4. Inspection outcomes may update asset status according to backend rules.
5. Important mutations create activity log entries for traceability.
6. Public users can retrieve approved passport information by asset code without authentication.

## Current Integration Notes
- `GET /api/public/assets/:assetCode` now includes `recentInspections` for the public passport timeline.
- `GET /api/inspections` now supports backend text search for the frontend inspection filters.
- Dashboard charts are derived client-side from existing backend list endpoints rather than dedicated chart endpoints.
- `GET /api/dashboard/recent-activity` returns the latest activity feed for authenticated staff users.
- Non-production localhost frontend fallback ports are accepted by backend CORS checks so the demo remains usable if Vite moves off `5173`.
- The tamper demonstration is implemented only as a local backend script and is not part of the HTTP contract.

## Boundaries
- No blockchain code, wallets, contracts, or chain terminology in Phase 1 deliverables
- The frontend must not imply live blockchain connectivity
