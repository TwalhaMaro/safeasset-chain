const fs = require("fs");
const path = require("path");

process.env.JWT_SECRET = process.env.JWT_SECRET || "build-secret";
process.env.DATABASE_URL = process.env.DATABASE_URL || "file:./dev.db";
process.env.CORS_ORIGIN =
  process.env.CORS_ORIGIN || "http://localhost:5173,http://localhost:3000";

require("../src/app");

const distDir = path.join(__dirname, "..", "dist");
fs.mkdirSync(distDir, { recursive: true });
fs.writeFileSync(
  path.join(distDir, "build-info.json"),
  JSON.stringify(
    {
      builtAt: new Date().toISOString(),
      artifact: "SafeAsset Chain backend validation build"
    },
    null,
    2
  )
);

console.log("Backend build validation completed.");
