# Environment Setup

## Backend
Create `backend/.env` from `backend/.env.example`.

Required for the full Phase 2C integration:
- `PORT=4000`
- `DATABASE_URL="file:./dev.db"`
- `JWT_SECRET="development-secret"`
- `CORS_ORIGIN="http://localhost:5173,http://localhost:3000"`
- `SEPOLIA_RPC_URL="https://your-read-only-sepolia-rpc"`
- `CONTRACT_ADDRESS="0x755b738920e20d1140e1d3ea2f7dcb7b5c2f997c"`
- `EXPECTED_CHAIN_ID=11155111`
- `SEPOLIA_EXPLORER_BASE_URL="https://sepolia.etherscan.io"`

## Frontend
Create `frontend/.env` from `frontend/.env.example`.

Required values:
- `VITE_API_BASE_URL="http://localhost:4000/api"`
- `VITE_CONTRACT_ADDRESS="0x755b738920e20d1140e1d3ea2f7dcb7b5c2f997c"`
- `VITE_CHAIN_ID=11155111`
- `VITE_BLOCKCHAIN_ENABLED=true`

## Security Rules
- Never place a private key in `backend/.env`
- Never place a private key in `frontend/.env`
- Use MetaMask for transaction signing
- Use a read-only RPC URL on the backend
- Restart the backend after changing backend environment values
- Treat an unavailable RPC read as `UNAVAILABLE`, never as proof of tampering
