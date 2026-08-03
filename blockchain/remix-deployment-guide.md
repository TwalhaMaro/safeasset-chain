# SafeAssetRegistry Remix Deployment Guide

## 1. Open Remix
1. Open [Remix IDE](https://remix.ethereum.org/) in your browser.
2. Allow the workspace to load fully before creating files.

## 2. Create The Solidity File
1. In the File Explorer, create a folder if desired for your contract files.
2. Create a new file named `SafeAssetRegistry.sol`.
3. Copy the contents of `blockchain/contracts/SafeAssetRegistry.sol` into that file.

## 3. Compile The Contract
1. Open the Solidity Compiler tab.
2. Select compiler version `0.8.20` or another compatible `0.8.x` compiler supported by Remix.
3. Confirm the file pragma is compatible.
4. Click `Compile SafeAssetRegistry.sol`.
5. Ensure the contract compiles without errors before continuing.

## 4. Test In Remix VM First
1. Open the Deploy & Run Transactions tab.
2. Set Environment to `Remix VM (Cancun)` or the current Remix VM option.
3. Deploy the contract.
4. Confirm that the deployed contract exposes the expected owner, authorization, asset, inspection, and verification functions.
5. Use the manual checklist in `manual-test-checklist.md` to test the write and read flows locally before moving to Sepolia.

## 5. Connect MetaMask
1. Install MetaMask if it is not already installed.
2. Unlock MetaMask in your browser.
3. Do not paste private keys into Remix.
4. Keep your seed phrase and private key outside this project.

## 6. Select Sepolia
1. In MetaMask, switch the active network to `Sepolia`.
2. Confirm the selected wallet is the intended administrator wallet.
3. Ensure the wallet has enough Sepolia ETH for deployment and test transactions.

## 7. Deploy To Sepolia
1. In Remix, change Environment to `Injected Provider - MetaMask`.
2. Approve the MetaMask connection request.
3. Confirm that Remix now shows the Sepolia-connected wallet.
4. Choose `SafeAssetRegistry` in the contract selector.
5. Click `Deploy`.
6. Review the MetaMask gas estimate and deployment request.
7. Confirm the transaction in MetaMask.
8. Wait for Sepolia confirmation.

## 8. Copy The Deployed Contract Address
1. After deployment succeeds, find the contract under `Deployed Contracts`.
2. Copy the deployed contract address.
3. Save it somewhere safe for later Phase 2 integration.

## 9. Obtain The ABI
1. Open the Solidity Compiler tab.
2. Open `Compilation Details` for `SafeAssetRegistry`.
3. Copy the ABI JSON from Remix.
4. Compare it with `blockchain/abi/SafeAssetRegistry.abi.json`.
5. Save the ABI for later backend/frontend integration.

## 10. Register An Administrator Asset
1. Prepare an asset code such as `FE-001`.
2. Prepare a metadata hash as a `bytes32` hex value.
3. In the deployed contract panel, call:
   - `registerAsset("FE-001", 0x...)`
4. Confirm the MetaMask transaction.
5. After confirmation, call `getAsset("FE-001")` to confirm:
   - the asset code
   - the metadata hash
   - the registration timestamp
   - the registrar wallet
   - active status

## 11. Authorise A Technician Wallet
1. Decide which Sepolia wallet will act as the technician.
2. From the owner wallet, call:
   - `authorizeTechnician(technicianWalletAddress)`
3. Confirm the transaction in MetaMask.
4. Verify authorization by calling:
   - `isAuthorizedTechnician(technicianWalletAddress)`

## 12. Record An Inspection Proof
1. Switch MetaMask to the authorized technician wallet.
2. Prepare:
   - inspection code
   - asset code
   - `bytes32` SHA-256 record hash
   - condition string such as `SAFE`, `WARNING`, or `UNSAFE`
3. In Remix, call:
   - `recordInspection("INS-001", "FE-001", 0x..., "SAFE")`
4. Confirm the transaction in MetaMask.

## 13. Read The Stored Inspection
1. Call:
   - `getInspection("INS-001")`
2. Confirm that Remix returns:
   - inspection code
   - asset code
   - stored record hash
   - condition
   - block timestamp
   - recording wallet
   - existence status

## 14. Verify A Hash
1. Use the same inspection code with the original record hash:
   - `verifyInspection("INS-001", 0xoriginalHash)`
2. Confirm the call returns `true`.
3. Call again with a different hash:
   - `verifyInspection("INS-001", 0xincorrectHash)`
4. Confirm the call returns `false`.
5. Because this is a `view` function, no transaction is required.

## Additional Notes
- Always test in Remix VM before Sepolia.
- Always keep the administrator and technician responsibilities clear during testing.
- Do not store private keys, seed phrases, or secrets in this repository.
- The blockchain only proves that a hash was anchored by a wallet at a time. It does not prove the real-world inspection was truthful.
