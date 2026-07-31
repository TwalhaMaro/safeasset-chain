export const roles = {
  ADMIN: "ADMIN",
  TECHNICIAN: "TECHNICIAN"
};

export const assetStatuses = ["SAFE", "WARNING", "UNSAFE", "OVERDUE", "DECOMMISSIONED"];
export const inspectionConditions = ["SAFE", "WARNING", "UNSAFE", "OVERDUE"];
export const defaultPageSize = 10;
export const dashboardAssetSampleSize = 100;
export const publicSystemNotice =
  "Information retrieved from the institution's equipment-management database.";

export const navItems = [
  { to: "/dashboard", label: "Dashboard", icon: "dashboard", roles: [roles.ADMIN, roles.TECHNICIAN] },
  { to: "/assets", label: "Assets", icon: "assets", roles: [roles.ADMIN, roles.TECHNICIAN] },
  { to: "/inspections", label: "Inspections", icon: "inspections", roles: [roles.ADMIN, roles.TECHNICIAN] },
  { to: "/users", label: "Users", icon: "users", roles: [roles.ADMIN] }
];
