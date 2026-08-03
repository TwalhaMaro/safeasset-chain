# SafeAssetRegistry Manual Test Checklist

## Pre-Test Setup
- Compile `SafeAssetRegistry.sol` in Remix with Solidity `0.8.20` or a compatible `0.8.x` compiler.
- Deploy first in Remix VM.
- Keep one account as the owner/registrar.
- Keep a different account available as the technician.
- Prepare sample hashes as valid `bytes32` values.

## Checklist
- [ ] Owner deployment
  - Deploy from the intended registrar account.
  - Confirm `owner()` returns the deployer address.

- [ ] Successful technician authorisation
  - From the owner account, call `authorizeTechnician(technicianAddress)`.
  - Confirm `isAuthorizedTechnician(technicianAddress)` returns `true`.

- [ ] Failed non-owner authorisation
  - From a non-owner account, call `authorizeTechnician(...)`.
  - Confirm the transaction reverts.

- [ ] Successful asset registration
  - From the owner account, call `registerAsset("FE-001", metadataHash)`.
  - Confirm `getAsset("FE-001")` returns the stored proof and active status.

- [ ] Duplicate asset rejection
  - Attempt to register `FE-001` again.
  - Confirm the transaction reverts.

- [ ] Unknown asset inspection rejection
  - From an authorized technician account, call `recordInspection("INS-UNKNOWN", "UNKNOWN-ASSET", hash, "SAFE")`.
  - Confirm the transaction reverts.

- [ ] Unauthorised technician rejection
  - From a wallet that has not been authorized, call `recordInspection(...)`.
  - Confirm the transaction reverts.

- [ ] Successful inspection recording
  - From an authorized technician wallet, call `recordInspection("INS-001", "FE-001", recordHash, "SAFE")`.
  - Confirm `getInspection("INS-001")` returns the stored proof.

- [ ] Duplicate inspection rejection
  - Attempt to record `INS-001` again.
  - Confirm the transaction reverts.

- [ ] Correct-hash verification
  - Call `verifyInspection("INS-001", originalRecordHash)`.
  - Confirm the return value is `true`.

- [ ] Incorrect-hash verification
  - Call `verifyInspection("INS-001", differentHash)`.
  - Confirm the return value is `false`.

- [ ] Asset decommissioning
  - From the owner account, call `decommissionAsset("FE-001")`.
  - Confirm `getAsset("FE-001")` now reports inactive status.

- [ ] Inspection rejection after decommissioning
  - From an authorized technician account, attempt `recordInspection("INS-002", "FE-001", newHash, "WARNING")`.
  - Confirm the transaction reverts.

## Optional Negative Checks
- [ ] Empty asset code rejection
- [ ] Empty inspection code rejection
- [ ] Empty condition rejection
- [ ] Zero-address technician rejection
- [ ] Zero metadata hash rejection
- [ ] Zero inspection hash rejection

## Expected Practical Outcome
- Registration and inspection proofs are immutable once written.
- Public reads and hash verification work without sending transactions.
- The contract acts as an integrity anchor, not as a full replacement for the SQLite application data.
