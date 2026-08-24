# SafeAsset Chain

SafeAsset Chain is a full-stack equipment inspection platform with independently verifiable record integrity. It combines operational asset management in React, Express, Prisma, and SQLite with immutable proof anchoring on the Sepolia network.

The application keeps complete business records off-chain. Only deterministic hashes and minimal proof metadata are recorded by the deployed `SafeAssetRegistry` contract, allowing users to detect later changes without exposing inspection contents publicly.

## Overview

Administrators manage equipment records, users, lifecycle states, and blockchain registration. Technicians record inspections and maintenance outcomes. Public asset passports expose approved operational information and a live integrity result without requiring authentication.

## Key Features

- Role-based administration and technician workflows
- Equipment registration, lifecycle status, and inspection scheduling
- Inspection history, dashboard metrics, QR codes, and public asset passports
- MetaMask-signed asset and inspection proof transactions
- Read-only backend validation of Sepolia receipts, events, and contract state
- Mutation activity history for administrative oversight
- Clear `VERIFIED`, `TAMPERED`, `NOT_ANCHORED`, and `UNAVAILABLE` integrity states
- Safe local tooling for testing privileged database modification

## Architecture

![SafeAsset Chain architecture](docs/diagrams/v2-blockchain-architecture.png)

- **Data boundary:** SQLite stores complete records; Sepolia stores hashes and minimal proof metadata
- **Signing boundary:** MetaMask signs in the browser; the backend is read-only and never handles private keys

See [Architecture](docs/architecture.md) and [Blockchain Integration](docs/blockchain-integration.md) for the data and verification flows.

## How Integrity Verification Works

1. Complete operational records remain in the application database.
2. The backend generates a deterministic fingerprint from an approved record projection.
3. MetaMask anchors that fingerprint to the deployed contract on Sepolia.
4. Verification recalculates the fingerprint from the current record.
5. A mismatch produces an integrity alert without changing the equipment's operational status.

## Technology Stack

| Layer | Technologies |
| --- | --- |
| Frontend | React, Vite, Tailwind CSS, React Router, Axios, Recharts, React Hook Form, Vitest |
| Backend | Node.js, Express, Prisma, SQLite, JWT, Zod, Jest, Supertest |
| Blockchain | Solidity, Ethers.js, MetaMask, Ethereum Sepolia |

## Repository Structure

```text
safeasset-chain/
|-- backend/       API, Prisma schema, seed data, scripts, and backend tests
|-- blockchain/    SafeAssetRegistry source, ABI, and contract operations guides
|-- docs/          Architecture, API, database, environment, and deployment references
|-- frontend/      React application, UI components, routes, and frontend tests
|-- AGENTS.md      Engineering constraints and verification requirements
|-- package.json   Workspace orchestration
`-- README.md
```

## Blockchain Configuration

| Property | Value |
| --- | --- |
| Network | Sepolia |
| Chain ID | `11155111` |
| Contract | `0x755b738920e20d1140e1d3ea2f7dcb7b5c2f997c` |
| Deployment transaction | `0x84786097bc98c3a2dbb41eb96837a9c202bfb8271eaa37778cda5da7ff555d9d` |
| ABI | `blockchain/abi/SafeAssetRegistry.abi.json` |

The configured contract is already deployed. Do not deploy a replacement for normal application use.

## Prerequisites

- Node.js 20 or newer
- npm 10 or newer
- MetaMask for blockchain write operations
- Sepolia test ETH for transaction fees
- A read-only Sepolia RPC endpoint

## Installation

```bash
npm install
npx prisma generate --schema backend/prisma/schema.prisma
```

## Environment Configuration

Copy the environment templates:

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

On Windows PowerShell:

```powershell
Copy-Item backend/.env.example backend/.env
Copy-Item frontend/.env.example frontend/.env
```

Set a strong, unique `JWT_SECRET` and provide `SEPOLIA_RPC_URL` in `backend/.env`. Never place a private key in any environment file. See [Environment Setup](docs/environment.md) for all values.

## Database Setup

Apply the Prisma schema and load local development data:

```bash
npm run db:migrate
npm run db:seed
```

## Running Locally

Start the backend and frontend in separate terminals:

```bash
npm run dev:backend
```

```bash
npm run dev:frontend
```

- Application: `http://localhost:5173`
- API health check: `http://localhost:4000/api/health`
- Sample public passport: `http://localhost:5173/passport/FE-001`

If port `4000` is already in use, stop the existing backend process with `Ctrl+C` before starting another instance.

## Local Accounts

The seed command creates development-only accounts:

| Role | Email | Password |
| --- | --- | --- |
| Administrator | `admin@safeasset.local` | `AdminPass123!` |
| Technician | `technician@safeasset.local` | `TechPass123!` |

Replace these credentials before using the application outside a controlled local environment.

## Integrity Verification

1. Register an asset as an administrator.
2. Connect MetaMask on Sepolia and anchor the asset proof.
3. Ensure the technician wallet is stored locally and authorized by the contract owner.
4. Record an inspection as the technician and approve the proof transaction in MetaMask.
5. Wait for receipt validation, then verify the inspection or open its public passport.

`CONFIRMED` means a transaction receipt passed validation. `VERIFIED` is a separate result: the current record fingerprint matches the immutable on-chain proof.

## Local Integrity Testing

`backend/scripts/tamper-inspection.js` is an explicit local-only utility that changes a selected SQLite inspection field outside the API. It is not imported by the server, exposed as an endpoint, linked in the UI, or run automatically.

```bash
npm run integrity:tamper -- INSP-FE-001
```

Optionally provide a field and replacement value:

```bash
npm run integrity:tamper -- INSP-FE-001 notes "Changed directly in SQLite"
```

The utility shows the original and replacement values and requires typing `TAMPER`. Refresh integrity verification afterward to confirm that the application reports a mismatch.

Reset and reseed only the configured local SQLite database with:

```bash
npm run integrity:reset
```

Type `RESET` when prompted. This command cannot remove or change Sepolia records, so previously anchored identifiers cannot be reused.

## Quality Gates

```bash
npm run lint
npm run test
npm run build
npm run verify
```

Backend tests cover authentication, authorization, assets, inspections, public data, and blockchain receipt validation. Frontend tests cover protected navigation, operational states, forms, public passports, and integrity-state rendering.

## Security Model

- Passwords are hashed with bcrypt and protected routes require JWT authentication.
- Administrative and technician permissions are enforced by the API and smart contract.
- Private keys are never stored or processed by the application.
- Blockchain records are public; confidential inspection contents remain off-chain.
- Verification detects a mismatch but cannot prove that the original real-world inspection was truthful.
- SQLite is appropriate for local and single-node use; production deployments should use managed secrets, HTTPS, centralized logging, and a server-grade database.

## Known Limitations

- Integrity verification depends on Sepolia RPC availability.
- The contract owner is a single administrative authority.
- SQLite is not intended for high-concurrency, multi-node deployment.
- Blockchain proofs detect record changes but cannot establish the truthfulness of the original inspection.

## Future Improvements

- Managed identity, secret storage, HTTPS, and centralized observability
- A server-grade relational database for multi-user production workloads
- Multisignature or role-based contract administration
- RPC failover and expanded transaction lifecycle monitoring
- Automated Solidity tests and public source verification

## Documentation

- [Architecture](docs/architecture.md)
- [API Contract](docs/api.md)
- [Database Model](docs/database.md)
- [Environment Setup](docs/environment.md)
- [Blockchain Integration](docs/blockchain-integration.md)
- [Sepolia Deployment](docs/sepolia-deployment.md)
- [Smart Contract Guide](blockchain/README.md)
- [Historical Architecture Comparison](docs/phase-comparison.md)

## License

No open-source license has been assigned. All rights are reserved unless the repository owner adds a license file.
