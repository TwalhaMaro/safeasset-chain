# SafeAsset Chain Final Demonstration Script

Target duration: five to seven minutes.

## Before Presenting

- Start the backend with `npm run dev:backend`.
- Start the frontend with `npm run dev:frontend`.
- Confirm `http://localhost:4000/api/health` responds successfully.
- Unlock MetaMask, select Sepolia, and confirm the wallet has test ETH.
- Confirm the backend has a working read-only `SEPOLIA_RPC_URL`.
- Keep the inspection code and public passport URL available in a text note.
- Use a new asset and inspection code if a previous demonstration already anchored those identifiers.

## Part 1 - Centralized Application (about 90 seconds)

1. Log in as administrator.
   - Expected screen: dashboard metrics and recent activity are populated.
2. Open Assets and show an equipment passport.
   - Expected screen: identity, location, operational status, QR code, and inspection history.
3. Register a new demonstration asset if needed.
   - Explain that the complete equipment record is stored in SQLite.
4. Log in as technician and record an inspection.
   - Use a clear condition, action, and next-inspection date.
   - Expected screen: the local inspection exists and its blockchain state is pending until a real transaction is confirmed.

Suggested explanation: "SQLite provides fast operational storage for complete equipment and inspection records. At this point the institution controls the only copy of that history."

## Part 2 - Blockchain Integration (about two minutes)

1. Return to the asset and anchor its metadata proof if it is not already registered.
   - MetaMask must show Sepolia and the deployed contract transaction.
2. Confirm the transaction in MetaMask.
   - Expected screen: transaction progress followed by `CONFIRMED`; verification remains separate until a read check completes.
3. Ensure the technician wallet is authorized on-chain.
4. Open the new inspection and submit its proof.
5. Confirm the real MetaMask transaction and wait for the Sepolia receipt.
6. Select Refresh verification.
   - Expected screen: `CONFIRMED` transaction state and `VERIFIED` integrity state.
   - Current database hash and on-chain hash must be identical.
7. Open the transaction reference and briefly show Sepolia Etherscan.
8. Open the public passport through the QR code or public link.
   - Expected screen: a prominent `VERIFIED` report, last verification time, Sepolia network, transaction reference, contract reference, and matching hashes.

Suggested explanation: "Only the deterministic proof is public on Sepolia. The complete operational record remains in SQLite."

## Part 3 - Controlled Tampering (about two minutes)

1. Copy the inspection code from the verified report.
2. In a terminal run:

```bash
npm run demo:tamper -- INSP-YOUR-CODE
```

3. Select `condition`, `actionTaken`, `notes`, `recommendations`, or `nextInspectionDate`.
4. Show the old and replacement values.
5. Type `TAMPER` when prompted.
   - Explain that the script writes directly to SQLite and bypasses the API.
   - The script does not update Sepolia, the stored proof hash, transaction hash, or block number.
6. Return to the public passport and refresh the page.
   - Expected screen: `TAMPERING DETECTED`.
   - Operational condition may still be a legitimate business label such as `SAFE`; integrity is shown separately.
7. Compare the side-by-side hashes.
   - The current database hash must differ from the Sepolia blockchain hash.
8. Optionally use the copy controls and print the verification report.

Suggested explanation: "The current database record no longer matches the immutable inspection proof recorded on Sepolia. The system detects the change without placing the full inspection on a public blockchain."

## Part 4 - Conclusion (about 45 seconds)

"The database provides efficient operational storage, while blockchain provides independent integrity, traceability and tamper evidence."

Clarify that blockchain proves record integrity after anchoring, not the truth of the physical inspection itself.

## Recovery Guide

### MetaMask rejection

- Expected state: the application reports that connection, network switching, or signing was rejected.
- Recovery: reopen the action and approve it. No fake success or transaction hash is stored.

### Slow Sepolia confirmation

- Expected state: MetaMask or the transaction modal remains pending.
- Recovery: keep the page open, inspect the transaction hash on Sepolia Etherscan, and wait for mining. Do not submit a second transaction unless the first transaction failed or was dropped.

### RPC failure

- Expected state: `VERIFICATION TEMPORARILY UNAVAILABLE`, never `TAMPERING DETECTED`.
- Recovery: verify `SEPOLIA_RPC_URL`, restart the backend if its environment changed, and refresh verification.

### Asset already registered

- Expected state: the contract or backend rejects the duplicate asset code.
- Recovery: use the existing asset proof or create a genuinely new asset code. On-chain identifiers are immutable and cannot be reset locally.

### Technician not authorized

- Expected state: the inspection transaction reverts or the application blocks the anchoring workflow.
- Recovery: log in as administrator, associate the correct public wallet, authorize it through MetaMask, then retry with that wallet.

### Duplicate inspection code

- Expected state: the contract rejects the duplicate proof.
- Recovery: record a new local inspection so the application generates a new inspection code, then anchor that proof.

### Resetting the local demonstration

Run `npm run demo:reset` and type `RESET`. This deletes and reseeds local SQLite only. Sepolia proofs remain immutable, so use newly generated inspection codes and a new asset code when repeating the complete anchoring demonstration.
