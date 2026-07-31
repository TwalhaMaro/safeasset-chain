# SafeAsset Chain Database Contract

## Status
This document describes the verified Phase 1 centralized persistence contract on July 31, 2026. Prisma manages the SQLite schema used by the delivered backend.

## Database Technology
- ORM: Prisma
- Engine: SQLite

## Entities

### User
- `id`
- `fullName`
- `email` unique
- `passwordHash`
- `role`
- `active`
- `createdAt`
- `updatedAt`

Constraints and rules:
- `email` must be unique
- `role` is limited to `ADMIN` or `TECHNICIAN`
- inactive users cannot authenticate

### Asset
- `id`
- `assetCode`
- `name`
- `category`
- `serialNumber`
- `manufacturer`
- `department`
- `location`
- `installationDate`
- `status`
- `description`
- `createdById`
- `createdAt`
- `updatedAt`

Constraints and rules:
- `assetCode` must be unique
- `serialNumber` should be unique when present
- `createdById` references `User.id`
- `status` should be validated against a documented allowlist in application code

### Inspection
- `id`
- `inspectionCode`
- `assetId`
- `technicianId`
- `inspectionDate`
- `condition`
- `actionTaken`
- `recommendations`
- `notes`
- `nextInspectionDate`
- `createdAt`
- `updatedAt`

Constraints and rules:
- `inspectionCode` must be unique
- `assetId` references `Asset.id`
- `technicianId` references `User.id`
- `nextInspectionDate`, when present, must be later than `inspectionDate`
- new inspections are not allowed for decommissioned assets

### ActivityLog
- `id`
- `userId`
- `action`
- `entityType`
- `entityId`
- `description`
- `createdAt`

Constraints and rules:
- `userId` references `User.id`
- important mutations should create an activity log row

## Relationships
- one `User` creates many `Asset` records
- one `User` performs many `Inspection` records
- one `User` produces many `ActivityLog` records
- one `Asset` has many `Inspection` records

## Suggested Validation Enums
These enums are required conceptually even if SQLite stores them as strings.

- user roles: `ADMIN`, `TECHNICIAN`
- asset statuses: at minimum `SAFE`, `UNSAFE`, `WARNING`, `OVERDUE`, `DECOMMISSIONED`
- inspection conditions: at minimum `SAFE`, `WARNING`, `UNSAFE`, `OVERDUE`

Recommended delete behavior:
- allow hard deletion only when an asset has no inspection records
- otherwise require `DECOMMISSIONED` status instead of deletion

## State Rules
- unsafe inspections update the related asset status to `UNSAFE`
- a valid safe inspection may update the related asset status to `SAFE`
- overdue handling must be applied consistently in queries and dashboard summaries
- database or ORM errors must be translated into safe API errors without leaking internals

## Index And Query Notes
- index `assetCode`
- index `serialNumber` if nullable uniqueness is implemented
- index `assetId` on inspections
- index `technicianId` on inspections
- index `createdAt` where recent activity queries depend on time ordering

## Documentation Risks
- The public asset passport projection still depends on backend implementation discipline to enforce the documented field allowlist
- The Phase 1 trust model is fully centralized, so a privileged database user can alter historical records unless an external integrity layer is added in a later phase
