# SafeAsset Chain Phase 1A QA Notes

## Purpose
This document captures the minimum QA focus for the intended Phase 1A backend contract and records current documentation risks that should be resolved before sign-off.

## Verification Scope
- authentication and authorization behavior
- asset lifecycle operations
- inspection creation and validation
- public asset lookup behavior
- user administration endpoints
- error handling and response consistency
- documentation consistency across architecture, API, and database contracts

## Expected Endpoint Coverage
- `GET /api/health`
- `POST /api/auth/login`
- `GET /api/auth/me`
- `GET /api/assets`
- `POST /api/assets`
- `GET /api/assets/:id`
- `PUT /api/assets/:id`
- `PATCH /api/assets/:id/status`
- `DELETE /api/assets/:id`
- `GET /api/assets/:id/inspections`
- `GET /api/inspections`
- `POST /api/inspections`
- `GET /api/inspections/:id`
- `GET /api/public/assets/:assetCode`
- `GET /api/users`
- `POST /api/users`
- `PATCH /api/users/:id/status`

## Minimum Behavioral Checks
- successful login returns a token and safe user fields only
- failed login rejects invalid credentials without leaking whether a user exists
- inactive users cannot authenticate
- protected routes reject missing or invalid tokens
- technicians cannot perform admin-only user management actions
- duplicate asset codes are rejected
- decommissioned assets cannot receive new inspections
- invalid inspection dates are rejected
- unsafe inspections update asset status consistently
- public asset lookup excludes internal-only fields
- unknown resources return the standard error envelope

## Documentation Review Notes
- The contract now consistently treats Phase 1A as backend-first with a placeholder frontend only.
- Response envelope expectations are aligned across architecture and API docs.
- Required role names and baseline status terminology are now documented.
- Pagination metadata, dashboard fields, delete-versus-decommission behavior, and public payload field allowlists are now explicitly documented for implementation.

## Current Risks And Ambiguities
- `backend/` is not present in the current workspace snapshot, so none of the documented Phase 1A backend behavior has been verified here.
- Backend implementation still must prove that the documented allowlists and public-field restrictions are enforced in code and tests.

## Commands And Test Evidence
- This docs-only agent reviewed files and repository structure only.
- No backend commands or automated tests were run from this agent scope.
