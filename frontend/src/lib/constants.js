export const roles = {
  ADMIN: "ADMIN",
  TECHNICIAN: "TECHNICIAN"
};

export const assetStatuses = ["SAFE", "WARNING", "UNSAFE", "OVERDUE", "DECOMMISSIONED"];
export const inspectionConditions = ["SAFE", "WARNING", "UNSAFE", "OVERDUE"];
export const blockchainStatuses = ["NOT_ANCHORED", "PENDING", "SUBMITTED", "CONFIRMED", "FAILED"];
export const verificationStatuses = [
  "NOT_CHECKED",
  "NOT_ANCHORED",
  "VERIFIED",
  "TAMPERED",
  "UNAVAILABLE"
];
export const defaultPageSize = 10;
export const dashboardAssetSampleSize = 100;
export const publicSystemNotice =
  "Operational records remain in the institution's equipment-management database. When enabled, immutable proof hashes are anchored on Sepolia.";
export const sepoliaChainId = Number(import.meta.env.VITE_CHAIN_ID || 11155111);
export const contractAddress =
  import.meta.env.VITE_CONTRACT_ADDRESS || "0x755b738920e20d1140e1d3ea2f7dcb7b5c2f997c";
export const blockchainEnabled =
  String(import.meta.env.VITE_BLOCKCHAIN_ENABLED ?? "true").toLowerCase() !== "false";
export const sepoliaExplorerBaseUrl = "https://sepolia.etherscan.io";

export const navItems = [
  { to: "/dashboard", label: "Dashboard", icon: "dashboard", roles: [roles.ADMIN, roles.TECHNICIAN] },
  { to: "/assets", label: "Assets", icon: "assets", roles: [roles.ADMIN, roles.TECHNICIAN] },
  { to: "/inspections", label: "Inspections", icon: "inspections", roles: [roles.ADMIN, roles.TECHNICIAN] },
  { to: "/users", label: "Users", icon: "users", roles: [roles.ADMIN] }
];
