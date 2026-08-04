# SafeAsset Chain

SafeAsset Chain is an equipment registration and inspection platform that combines efficient local operations with independent tamper evidence. React and Express manage complete records in SQLite; the deployed `SafeAssetRegistry` contract on Sepolia stores only immutable proof hashes and minimal public metadata.

## Problem Statement

A conventional database can manage equipment effectively, but a privileged database user can alter historical inspections. Phase 1 demonstrates that centralized weakness. Phase 2 retains the operational system and adds an independent integrity layer: the application recalculates each record hash and compares it with the immutable hash recorded on Sepolia.

Blockchain proves that a particular hash was recorded by a wallet at a particular time. It does not prove that the original inspection was truthful or that the physical equipment was actually inspected.

## Architecture

### Phase 1 baseline

- React + Vite frontend
- Express REST API with JWT authentication and role enforcement
- Prisma with a local SQLite database
- Full asset and inspection records stored centrally
- No independent evidence if a privileged database user alters history

### Phase 2 current system

- The complete Phase 1 application remains the operational system of record.
- MetaMask signs real Sepolia transactions in the browser.
- The backend calculates deterministic SHA-256 hashes and validates receipts, chain ID, contract address, and expected events through a read-only RPC provider.
- The backend never signs a transaction and never stores a private key.
- The public passport recalculates the latest inspection hash and compares it with the deployed contract.

Deployed contract:

- Network: Sepolia
- Chain ID: `11155111`
- Address: `0x755b738920e20d1140e1d3ea2f7dcb7b5c2f997c`
- Deployment transaction: `0x84786097bc98c3a2dbb41eb96837a9c202bfb8271eaa37778cda5da7ff555d9d`
- ABI: `blockchain/abi/SafeAssetRegistry.abi.json`

## Storage Boundaries

Stored in SQLite:

- complete asset metadata
- complete inspection contents
- users and roles
- operational status and scheduling
- transaction references and cached verification outcomes

Stored on Sepolia:

- asset code, metadata hash, timestamp, registrar, and active state
- inspection code, asset code, record hash, condition, timestamp, and technician wallet

Never store confidential inspection contents or private keys on-chain.

## Smart Contract

`blockchain/contracts/SafeAssetRegistry.sol` is self-contained for Remix. The owner can register and decommission assets and manage technician authorization. Authorized technicians can record immutable inspection proofs. Public callers can read proofs and compare candidate hashes without a transaction.

See `blockchain/remix-deployment-guide.md` for compilation and deployment instructions. The application is already configured for the deployed address above; do not deploy a replacement for normal project use.

## Installation

Requirements:

- Node.js 20 or newer
- npm
- MetaMask for blockchain writes
- Sepolia test ETH for transaction fees
- a read-only Sepolia RPC URL

Install all workspace dependencies:

```bash
npm install
npx prisma generate --schema backend/prisma/schema.prisma
```

## Configuration

Create `backend/.env` from `backend/.env.example`:

```env
PORT=4000
DATABASE_URL="file:./dev.db"
JWT_SECRET="replace-with-a-local-secret"
CORS_ORIGIN="http://localhost:5173,http://localhost:3000"
SEPOLIA_RPC_URL="https://your-read-only-sepolia-rpc"
CONTRACT_ADDRESS="0x755b738920e20d1140e1d3ea2f7dcb7b5c2f997c"
EXPECTED_CHAIN_ID=11155111
SEPOLIA_EXPLORER_BASE_URL="https://sepolia.etherscan.io"
```

Create `frontend/.env` from `frontend/.env.example`:

```env
VITE_API_BASE_URL="http://localhost:4000/api"
VITE_CONTRACT_ADDRESS="0x755b738920e20d1140e1d3ea2f7dcb7b5c2f997c"
VITE_CHAIN_ID=11155111
VITE_BLOCKCHAIN_ENABLED=true
```

Never put a private key in either environment file.

## Database

Apply the Prisma schema and seed the local database:

```bash
npm run db:migrate
npm run db:seed
```

## Running Locally

Use two terminals:

```bash
npm run dev:backend
```

```bash
npm run dev:frontend
```

- Application: `http://localhost:5173`
- API health: `http://localhost:4000/api/health`
- Example public passport: `http://localhost:5173/passport/FE-001`

If port `4000` is already in use, stop the earlier backend process with `Ctrl+C` instead of launching a second copy.

## Demo Accounts

- Administrator: `admin@safeasset.local` / `AdminPass123!`
- Technician: `technician@safeasset.local` / `TechPass123!`

These credentials are demonstration data only.

## Sepolia Demonstration

1. Unlock MetaMask and select Sepolia.
2. Log in as administrator and register an asset locally.
3. Anchor the asset with the deployed `SafeAssetRegistry` contract.
4. Ensure the technician wallet is stored locally and authorized on-chain.
5. Log in as technician and record an inspection.
6. Submit its proof through MetaMask and wait for confirmation.
7. Refresh verification and confirm that the current database hash equals the Sepolia hash.
8. Open the public passport and show the transaction and contract references.

The owner wallet used for initial testing is documented in `docs/sepolia-deployment.md`. No private key is stored in this repository.

## Tamper Demonstration

The utility directly changes one operational inspection value in local SQLite. It never updates the blockchain or local proof-reference fields, is not an HTTP endpoint, and is not linked in the application.

Interactive use:

```bash
npm run demo:tamper -- INSP-20260804074914-SJ0E6Z
```

Preselect a field and replacement:

```bash
npm run demo:tamper -- INSP-20260804074914-SJ0E6Z notes "Changed directly in SQLite"
```

The script displays the old and new values and requires typing `TAMPER`. Refresh the inspection verification or public passport afterward. The application should show `TAMPERING DETECTED` and different current-database and Sepolia hashes.

## Demonstration Reset

```bash
npm run demo:reset
```

Type `RESET` when prompted. For deliberate non-interactive local use:

```bash
npm run demo:reset -- --yes
```

Reset deletes and reseeds only the configured local SQLite database. It cannot delete Sepolia records. New seeded inspection codes do not correspond to old on-chain proofs, and duplicate on-chain identifiers cannot be reused; create and anchor a new demonstration inspection when repeating the Sepolia flow.

## Testing

```bash
npm run lint
npm run test
npm run build
npm run verify
```

Database commands:

```bash
npm run db:migrate
npm run db:seed
```

## Verification States

- `VERIFIED`: current canonical SQLite hash exactly matches the Sepolia proof.
- `TAMPERED`: the current hash differs from the immutable proof.
- `NOT_ANCHORED`: no valid on-chain proof exists for that identifier.
- `UNAVAILABLE`: the RPC read or canonical reconstruction could not be completed; this is not labelled as tampering.

`CONFIRMED` describes a validated transaction receipt. It never automatically means the current database record is `VERIFIED`.

## Security Limitations

- Public blockchain data and wallet addresses are visible to everyone.
- Blockchain cannot validate real-world truth or inspector honesty.
- A compromised frontend could present misleading information; transaction details should remain independently inspectable.
- JWT and local development credentials must be replaced for production.
- SQLite is suitable for this demonstration, not a high-concurrency production deployment.
- RPC availability affects live verification, so unavailable checks fail closed without asserting tampering.
- The owner account is a single administrative authority in the current contract.

## Future Improvements

- production identity and secret management
- multisignature or role-based contract administration
- transaction lifecycle persistence before mining
- stronger observability and RPC failover
- database migration to a production server database
- automated Solidity tests and contract verification on Etherscan
- selective disclosure for sensitive inspection information

## Documentation

- `docs/final-demo-script.md`: five-to-seven-minute presentation sequence
- `docs/architecture.md`: system boundaries and proof flows
- `docs/api.md`: REST API contract
- `docs/blockchain-integration.md`: canonical hashing and verification rules
- `docs/environment.md`: environment configuration
- `docs/sepolia-deployment.md`: deployed contract reference
- `docs/phase-comparison.md`: Phase 1 and Phase 2 comparison
- `blockchain/remix-deployment-guide.md`: Remix workflow

## Current Status

Phase 2C is demonstration-ready: centralized operations are preserved, real MetaMask and Sepolia integration remains active, and verification distinguishes verified, tampered, unavailable, and missing-proof states.
