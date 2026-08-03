const dotenv = require("dotenv");

dotenv.config();

function parseCorsOrigins(value) {
  if (!value) {
    return ["http://localhost:5173", "http://localhost:3000"];
  }

  if (value.trim() === "*") {
    return "*";
  }

  return value
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
}

const env = {
  port: Number(process.env.PORT || 4000),
  databaseUrl: process.env.DATABASE_URL || "file:./dev.db",
  jwtSecret: process.env.JWT_SECRET || "development-secret",
  corsOrigin: parseCorsOrigins(process.env.CORS_ORIGIN),
  nodeEnv: process.env.NODE_ENV || "development",
  sepoliaRpcUrl: process.env.SEPOLIA_RPC_URL || "",
  contractAddress:
    process.env.CONTRACT_ADDRESS || "0x755b738920e20d1140e1d3ea2f7dcb7b5c2f997c",
  expectedChainId: Number(process.env.EXPECTED_CHAIN_ID || 11155111),
  sepoliaExplorerBaseUrl:
    process.env.SEPOLIA_EXPLORER_BASE_URL || "https://sepolia.etherscan.io"
};

env.blockchainEnabled = Boolean(env.sepoliaRpcUrl && env.contractAddress);

module.exports = {
  env
};
