# SafeAsset Chain Blockchain Integration

## Deployment Used
- Network: Sepolia
- Chain ID: `11155111`
- Contract address: `0x755b738920e20d1140e1d3ea2f7dcb7b5c2f997c`
- ABI: `blockchain/abi/SafeAssetRegistry.abi.json`
- Deployment transaction: `0x84786097bc98c3a2dbb41eb96837a9c202bfb8271eaa37778cda5da7ff555d9d`

## Hashing Rules
Authoritative hashing happens only in the backend.

Asset metadata hash fields, in fixed order:
- `version`
- `assetCode`
- `name`
- `category`
- `serialNumber`
- `manufacturer`
- `department`
- `location`
- `installationDate`
- `description`

Inspection record hash fields, in fixed order:
- `version`
- `inspectionCode`
- `assetCode`
- `technicianId`
- `inspectionDate`
- `condition`
- `actionTaken`
- `recommendations`
- `notes`
- `nextInspectionDate`

Normalization rules:
- strings are trimmed
- empty strings become `null`
- dates are stored as ISO-8601 UTC strings
- blockchain-only database fields are excluded from hashing

## Local Blockchain Statuses
- `NOT_ANCHORED`: no proof prepared or recorded yet
- `PENDING`: local proof stored and ready for MetaMask anchoring
- `SUBMITTED`: reserved for future intermediate tracking
- `CONFIRMED`: backend verified the mined Sepolia receipt and expected event
- `FAILED`: the backend rejected the receipt or contract verification

## Verification Statuses
- `NOT_CHECKED`: verification not yet run
- `NOT_ANCHORED`: no valid proof exists on the deployed contract
- `VERIFIED`: current local data matches the stored or on-chain proof
- `TAMPERED`: current local data no longer matches the stored or on-chain proof
- `UNAVAILABLE`: Sepolia verification could not be completed from the backend

Transaction state and verification state are independent. A validated `CONFIRMED` receipt does not imply that the current SQLite record remains `VERIFIED`.

## Backend Verification Rules
- receipt must exist
- transaction must target the configured contract address
- transaction chain ID must equal `11155111`
- receipt status must be successful
- expected contract event must be present with matching arguments
- verification reads the immutable contract hash rather than trusting the original hash cached in SQLite
- unsupported canonical versions fail closed as `UNAVAILABLE` instead of being rehashed with current rules

## Security Notes
- MetaMask signs all write transactions
- The backend uses a read-only RPC connection only
- No wallet private keys are stored anywhere in the repository
- On-chain proofs improve tamper detection but do not prove real-world inspection truth by themselves
