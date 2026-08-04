# SafeAsset Chain API Contract

## Status
This document describes the Phase 2B backend contract on August 3, 2026. Centralized records remain in SQLite, while Sepolia proofs are anchored and verified through separate endpoints.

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

- `POST /assets/:id/blockchain/prepare`
  - Purpose: generate the authoritative asset metadata hash locally
  - Auth: protected, admin only

- `POST /assets/:id/blockchain/confirm`
  - Purpose: verify a real Sepolia transaction against the configured contract and persist proof metadata
  - Auth: protected, admin only
  - Expected body: `transactionHash`

- `GET /assets/:id/blockchain/status`
  - Purpose: compare the current local asset snapshot to any stored or on-chain proof
  - Auth: protected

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
  - Purpose: record an inspection locally, generate the authoritative SHA-256 hash, and set initial blockchain proof state
  - Auth: protected

- `GET /inspections/:id`
  - Purpose: fetch one inspection by internal identifier
  - Auth: protected

- `POST /inspections/:id/blockchain/confirm`
  - Purpose: verify the mined Sepolia transaction and persist confirmed proof metadata
  - Auth: protected
  - Expected body: `transactionHash`

- `POST /inspections/:id/blockchain/retry`
  - Purpose: reset a failed or pending inspection proof for another MetaMask anchoring attempt
  - Auth: protected

- `GET /inspections/:id/verification`
  - Purpose: recompute the current local inspection hash using its stored canonical version and compare it to the live Sepolia proof
  - Auth: protected
  - Integrity status: `VERIFIED`, `TAMPERED`, `NOT_ANCHORED`, or `UNAVAILABLE`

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
    - `integrity`
  - Public inspection fields:
    - `inspectionCode`
    - `inspectionDate`
    - `condition`
    - `nextInspectionDate`
  - Must exclude internal notes, password data, activity logs, and internal-only audit details

- `GET /public/inspections/:inspectionCode/verification`
  - Purpose: return a safe, read-only integrity result for one inspection code
  - Auth: public
  - Returns: `inspectionCode`, `assetCode`, `localHash`, `blockchainHash`, `match`, `status`, `blockchainStatus`, `transactionHash`, `blockNumber`, `checkedAt`, and a non-sensitive failure reason when applicable
  - Must not return notes, recommendations, actions, technician IDs, authentication data, or complete canonical payload contents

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

- `POST /users/:id/wallet`
  - Purpose: store a public wallet address locally for a user
  - Auth: protected, admin only

- `GET /users/:id/wallet-status`
  - Purpose: compare the stored wallet to the on-chain technician authorization state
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
