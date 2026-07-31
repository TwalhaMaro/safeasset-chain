# SafeAsset Chain API Contract

## Status
This document describes the centralized backend contract verified on July 31, 2026, for the Phase 1C centralized application freeze.

## Base URL
- Base path: `/api`
- Content type: `application/json`

## Response Envelope
- Success responses: `{ "success": true, "data": ... }`
- Error responses: `{ "success": false, "error": { "message": "...", "code": "..." } }`

## Pagination Envelope
- List endpoints return:
  - `items`
  - `pagination.page`
  - `pagination.pageSize`
  - `pagination.totalItems`
  - `pagination.totalPages`

## Authentication
- Protected endpoints require `Authorization: Bearer <token>`
- Only active users may authenticate successfully
- Password hashes must never appear in any response

## Roles
- `ADMIN`: full asset management, inspection visibility, dashboard access, activity visibility, and user administration
- `TECHNICIAN`: asset viewing, dashboard access, inspection creation, and inspection history viewing
- public users: public asset passport lookup only

## Endpoints

### Health
- `GET /health`
  - Purpose: liveness check
  - Auth: public

### Authentication
- `POST /auth/login`
  - Purpose: authenticate a user and return a JWT plus safe user profile data
  - Auth: public
  - Expected body: `email`, `password`

- `GET /auth/me`
  - Purpose: return the current authenticated user profile
  - Auth: protected

### Dashboard
- `GET /dashboard/summary`
  - Purpose: summary metrics for dashboard cards
  - Auth: protected
  - Current response fields:
    - `totalAssets`
    - `safeAssets`
    - `warningAssets`
    - `unsafeAssets`
    - `overdueAssets`
    - `decommissionedAssets`
    - `totalInspections`
    - `upcomingInspections`

- `GET /dashboard/recent-activity`
  - Purpose: recent mutation history
  - Auth: protected
  - Current response item fields:
    - `id`
    - `action`
    - `entityType`
    - `entityId`
    - `description`
    - `createdAt`
    - `user`
  - Auth note:
    - authenticated staff users receive recent activity entries

### Assets
- `GET /assets`
  - Purpose: paginated asset listing with search and filters
  - Auth: protected
  - Query support: `page`, `pageSize`, `search`, `status`, `category`, `department`, `location`

- `POST /assets`
  - Purpose: create an asset
  - Auth: protected

- `GET /assets/:id`
  - Purpose: fetch one asset by internal identifier
  - Auth: protected
  - Response includes `latestInspection`

- `PUT /assets/:id`
  - Purpose: replace editable asset fields
  - Auth: protected

- `PATCH /assets/:id/status`
  - Purpose: update asset lifecycle or operational status
  - Auth: protected

- `DELETE /assets/:id`
  - Purpose: remove an asset when business rules allow it
  - Auth: protected
  - Rule: if an asset has inspection history, reject deletion and require decommissioning instead

- `GET /assets/:id/inspections`
  - Purpose: fetch inspection history for a specific asset
  - Auth: protected

### Inspections
- `GET /inspections`
  - Purpose: paginated inspection listing with useful filtering
  - Auth: protected
  - Query support: `page`, `pageSize`, `search`, `assetId`, `technicianId`, `condition`, `fromDate`, `toDate`

- `POST /inspections`
  - Purpose: record an inspection and apply resulting asset state changes
  - Auth: protected

- `GET /inspections/:id`
  - Purpose: fetch one inspection by internal identifier
  - Auth: protected

### Public
- `GET /public/assets/:assetCode`
  - Purpose: return a safe public-facing asset passport view
  - Auth: public
  - Allowed top-level fields:
    - `assetCode`
    - `name`
    - `category`
    - `manufacturer`
    - `serialNumber`
    - `department`
    - `location`
    - `installationDate`
    - `status`
    - `description`
    - `latestInspection`
    - `recentInspections`
  - Public inspection fields:
    - `inspectionCode`
    - `inspectionDate`
    - `condition`
    - `nextInspectionDate`
  - Must exclude internal notes, password data, activity logs, and internal-only audit details

### Users
- `GET /users`
  - Purpose: list users for administration
  - Auth: protected, admin only

- `POST /users`
  - Purpose: create a user account
  - Auth: protected, admin only

- `PATCH /users/:id/status`
  - Purpose: activate or deactivate a user
  - Auth: protected, admin only

## Validation Expectations
- Validation errors use the standard error envelope
- IDs in path params are validated before database access
- Inspection dates cannot be unreasonably in the future
- `nextInspectionDate` must be later than `inspectionDate`
- Duplicate asset codes and duplicate serial numbers where constrained must be rejected cleanly

## Business Rule Notes
- Decommissioned assets cannot receive new inspections
- Unsafe inspections update the related asset status to `UNSAFE`
- Safe inspections with a valid future next-inspection date may update the related asset status to `SAFE`
- Important mutations should generate activity log entries
- Asset status allowlist: `SAFE`, `WARNING`, `UNSAFE`, `OVERDUE`, `DECOMMISSIONED`
- Inspection condition allowlist: `SAFE`, `WARNING`, `UNSAFE`, `OVERDUE`

## Demonstration Note
- `backend/scripts/tamper-inspection.js` is an educational local script that bypasses the API contract on purpose
- It is not an endpoint, must never run automatically, and must never be linked from the application UI
