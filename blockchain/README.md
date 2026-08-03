# SafeAsset Chain Blockchain Phase 2A

## Scope
This directory contains the isolated smart-contract deliverables for Phase 2A only.

It does not connect the React frontend or Express backend to the blockchain yet.
Phase 1 remains the active centralized application, and the blockchain work here is
intended for contract development, Remix testing, and manual Sepolia deployment.

## Contract Purpose
`SafeAssetRegistry.sol` stores immutable proof records for:

- asset registration
- asset decommissioning state
- inspection proof creation
- technician authorization status

Full asset and inspection payloads remain off-chain in SQLite. The contract stores only:

- asset code
- asset metadata hash
- registration timestamp
- registration wallet
- active/decommissioned status
- inspection code
- inspection asset code reference
- inspection record hash
- inspection condition/status label
- recording timestamp
- technician wallet
- existence flags

## Files
- `contracts/SafeAssetRegistry.sol`: self-contained Solidity contract
- `abi/SafeAssetRegistry.abi.json`: ABI for the final Phase 2A contract
- `remix-deployment-guide.md`: step-by-step Remix and Sepolia guide
- `manual-test-checklist.md`: manual validation checklist for practical testing

## Contract Design
The contract uses a simple self-contained owner model instead of external imports.

- `owner`: immutable registrar and contract administrator
- `authorizedTechnicians`: mapping of technician wallets allowed to write inspection proofs
- `assetProofs`: mapping of hashed asset codes to stored asset proof structs
- `inspectionProofs`: mapping of hashed inspection codes to immutable inspection proof structs

String identifiers are validated for non-empty input before use. Internally, the contract
uses `keccak256(bytes(identifier))` as the mapping key while still storing the original
string for human-readable reads and events.

## Access-Control Model
- Owner only:
  - authorize technician wallets
  - revoke technician wallets
  - register assets
  - decommission assets
- Authorized technician only:
  - record inspection proofs
- Public read-only:
  - read asset proofs
  - read inspection proofs
  - verify whether a candidate hash matches a stored inspection hash

## Public Functions
- `authorizeTechnician(address technician)`
- `revokeTechnician(address technician)`
- `isAuthorizedTechnician(address technician)`
- `registerAsset(string assetCode, bytes32 metadataHash)`
- `decommissionAsset(string assetCode)`
- `recordInspection(string inspectionCode, string assetCode, bytes32 recordHash, string condition)`
- `getAsset(string assetCode)`
- `getInspection(string inspectionCode)`
- `verifyInspection(string inspectionCode, bytes32 candidateHash)`

## Events
- `TechnicianAuthorized`
- `TechnicianRevoked`
- `AssetRegistered`
- `AssetDecommissioned`
- `InspectionRecorded`

## Security Review Summary
- Access control:
  - Owner-only and technician-only write paths are separated with explicit modifiers.
- Duplicate record protection:
  - Duplicate asset codes and inspection codes revert before storage.
- Empty value handling:
  - Empty identifiers and empty inspection conditions revert.
- Zero-value handling:
  - Zero addresses and zero hashes for recorded proofs revert.
- Accidental record replacement:
  - Proof mappings are write-once for registration and inspection creation.
- Reentrancy:
  - Not materially relevant because the contract does not call external contracts.
- Storage and gas:
  - Strings are stored for readability, but only a minimal off-chain proof footprint is kept.
- Privacy:
  - On-chain data is public. Do not store confidential asset details or raw inspection payloads.
- Real-world truth limitation:
  - The contract proves that a specific hash was recorded by a specific wallet at a specific time.
    It does not prove that the off-chain inspection was honest or factually correct.

## Notes For Phase 2 Integration
When the application is later integrated, the backend should:

- compute deterministic off-chain record hashes
- send only the required proof data on-chain
- retain full business data in SQLite
- treat on-chain proofs as integrity anchors, not replacements for operational storage
