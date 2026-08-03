# SafeAsset Chain

SafeAsset Chain is now in Phase 2B: the verified Phase 1 centralized application is preserved, while immutable asset and inspection proofs are anchored to the deployed `SafeAssetRegistry` contract on Sepolia. Full operational records still live in SQLite; the blockchain stores only proof hashes and minimal metadata.

## Project Overview
- `frontend/`: React + Vite staff UI, public passport, MetaMask integration, and proof display
- `backend/`: Express API, Prisma schema, SQLite persistence, JWT auth, deterministic hashing, and Sepolia receipt verification
- `blockchain/`: Solidity contract source, ABI, deployment guide, and manual test notes
- `docs/`: architecture, API, environment, Phase 1 comparison, and Sepolia integration notes

## Phase 2B Architecture
- React frontend manages user flows and requests MetaMask signatures
- Express backend remains the system of record for complete asset and inspection payloads
- SQLite stores full records plus local proof state, transaction metadata, and verification outcomes
- Sepolia stores immutable proofs only through the deployed contract at `0x755b738920e20d1140e1d3ea2f7dcb7b5c2f997c`
- Backend verification is read-only and never signs blockchain transactions

See:
- `docs/architecture.md`
- `docs/api.md`
- `docs/blockchain-integration.md`
- `docs/environment.md`
- `docs/sepolia-deployment.md`
- `docs/phase-comparison.md`

## Installation
1. Install workspace dependencies:
   - `npm install`
2. Create local environment files from:
   - `backend/.env.example`
   - `frontend/.env.example`

## Environment Setup
Backend:
- `PORT=4000`
- `DATABASE_URL="file:./dev.db"`
- `JWT_SECRET="development-secret"`
- `CORS_ORIGIN="http://localhost:5173,http://localhost:3000"`
- `SEPOLIA_RPC_URL="https://your-read-only-sepolia-rpc"`
- `CONTRACT_ADDRESS="0x755b738920e20d1140e1d3ea2f7dcb7b5c2f997c"`
- `EXPECTED_CHAIN_ID=11155111`

Frontend:
- `VITE_API_BASE_URL="http://localhost:4000/api"`
- `VITE_CONTRACT_ADDRESS="0x755b738920e20d1140e1d3ea2f7dcb7b5c2f997c"`
- `VITE_CHAIN_ID=11155111`
- `VITE_BLOCKCHAIN_ENABLED=true`

Never store private keys in the repo, frontend, backend, or environment examples.

## Database Migration And Seeding
- `npm run db:migrate`
- `npm run db:seed`

## Running
- Backend: `npm run dev:backend`
- Frontend: `npm run dev:frontend`

Default endpoints:
- Backend API: `http://localhost:4000/api`
- Frontend app: `http://localhost:5173`

## Demonstration Credentials
- Administrator: `admin@safeasset.local` / `AdminPass123!`
- Technician: `technician@safeasset.local` / `TechPass123!`

Seeded wallet used for initial Sepolia smoke testing:
- Owner wallet: `0x95BFD6441B0dE882C6AEf16B0bdd08983717C4c7`
- Technician wallet: `0x95BFD6441B0dE882C6AEf16B0bdd08983717C4c7`

## Sepolia Deployment Used By The App
- Network: Sepolia
- Chain ID: `11155111`
- Contract address: `0x755b738920e20d1140e1d3ea2f7dcb7b5c2f997c`
- Deployment transaction: `0x84786097bc98c3a2dbb41eb96837a9c202bfb8271eaa37778cda5da7ff555d9d`
- ABI: `blockchain/abi/SafeAssetRegistry.abi.json`

## Testing And Verification
- Lint all workspaces: `npm run lint`
- Run backend and frontend tests: `npm run test`
- Build backend and frontend: `npm run build`
- Run root verification: `npm run verify`

## Current Phase Status
Implemented in this repository state:
- preserved centralized Phase 1 asset and inspection workflows
- deterministic local SHA-256 proof generation
- MetaMask-driven Sepolia asset registration and inspection anchoring
- backend receipt and event verification against the deployed contract
- technician wallet storage and on-chain authorization status checks

Still manual outside the repo:
- MetaMask account selection and transaction approval
- providing a working read-only Sepolia RPC URL in `backend/.env`
