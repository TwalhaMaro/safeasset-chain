# SafeAsset Chain Architecture

## Scope
Phase 2C keeps the completed centralized application intact, uses the real Sepolia proof layer, and adds a demonstration-focused verification experience. SQLite remains the source of complete asset and inspection data. Sepolia stores only immutable proof hashes and minimal verification metadata through the deployed `SafeAssetRegistry` contract.

## Monorepo Layout
```text
safeasset-chain/
|-- backend/
|-- frontend/
|-- blockchain/
|-- docs/
|-- AGENTS.md
|-- package.json
`-- README.md
```

## Current Repository State On August 4, 2026
- `backend/` supports centralized CRUD plus deterministic proof hashing and read-only Sepolia verification
- `frontend/` remains a React + Vite app and now adds MetaMask-driven asset and inspection anchoring
- `blockchain/` contains the contract source, ABI, and deployment notes for the deployed Sepolia contract
- `docs/` reflects the hybrid Phase 2C architecture and final demonstration workflow

## System Design
- Express and SQLite remain the complete operational record system
- Prisma owns local schema evolution and seed data
- MetaMask signs blockchain transactions in the browser only
- The backend never signs transactions and never stores private keys
- The backend verifies transaction receipts, expected contract address, expected chain, and emitted events through a read-only Sepolia RPC provider

## Proof Model
- Asset proof stored on-chain:
  - asset code
  - asset metadata hash
  - registration timestamp
  - registrar wallet
  - active/decommissioned status
- Inspection proof stored on-chain:
  - inspection code
  - asset code
  - SHA-256 record hash
  - condition
  - recording timestamp
  - technician wallet

## Inspection Anchoring Flow
1. The frontend submits the full inspection payload to the backend.
2. The backend validates it, stores it in SQLite, creates a canonical ordered payload, hashes it with SHA-256, and marks the inspection `PENDING`.
3. The frontend requests MetaMask access and ensures Sepolia network `11155111`.
4. MetaMask submits `recordInspection(...)` to the deployed contract.
5. After confirmation, the frontend sends the real transaction hash to the backend.
6. The backend verifies the receipt and `InspectionRecorded` event before marking the record `CONFIRMED`.
7. A separate read-only verification recalculates the current SQLite hash and compares it with the contract proof before reporting `VERIFIED` or `TAMPERED`.

## Asset Anchoring Flow
1. The backend generates a canonical asset-metadata payload and SHA-256 hash.
2. MetaMask submits `registerAsset(...)`.
3. The backend verifies the receipt and `AssetRegistered` event before marking the asset proof `CONFIRMED`.

## Frontend Architecture
- React + Vite
- React Router
- Axios API layer
- Blockchain service using `ethers`
- `BlockchainProvider` for account and Sepolia state
- Shared proof and transaction-progress components

## Roles
- `ADMIN`: create and edit assets, anchor assets, save wallets, and request technician authorization or revocation
- `TECHNICIAN`: create inspections and anchor inspection proofs
- public users: access the public passport without authentication

## Boundaries
- Full records remain off-chain in SQLite
- The backend never signs transactions
- The contract address is fixed to `0x755b738920e20d1140e1d3ea2f7dcb7b5c2f997c`
- The app must never fabricate transaction hashes or simulate chain success
