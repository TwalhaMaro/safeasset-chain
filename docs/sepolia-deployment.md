# Sepolia Deployment Reference

## Active Contract
- Contract: `SafeAssetRegistry`
- Network: Sepolia
- Chain ID: `11155111`
- Address: `0x755b738920e20d1140e1d3ea2f7dcb7b5c2f997c`
- Deployment transaction: `0x84786097bc98c3a2dbb41eb96837a9c202bfb8271eaa37778cda5da7ff555d9d`
- ABI source: `blockchain/abi/SafeAssetRegistry.abi.json`

## Wallets Used For Initial Smoke Testing
- Owner wallet: `0x95BFD6441B0dE882C6AEf16B0bdd08983717C4c7`
- Technician wallet: `0x95BFD6441B0dE882C6AEf16B0bdd08983717C4c7`

## Manual User Steps Still Required
1. Install and unlock MetaMask in the browser.
2. Select the wallet above or another wallet that the owner authorizes on-chain.
3. Switch MetaMask to Sepolia.
4. Fund the wallet with test ETH if writes are required.
5. Provide a working read-only Sepolia RPC URL in `backend/.env`.
6. Approve the asset registration and inspection transactions when prompted.

## What The App Verifies Automatically
- configured contract address
- configured chain ID
- mined transaction receipt
- expected event payload
- stored on-chain proof hash for inspections
