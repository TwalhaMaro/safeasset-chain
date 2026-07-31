const fs = require("fs");
const path = require("path");
const { spawnSync } = require("child_process");

const backendRoot = path.join(__dirname, "..");

function getCommand(command) {
  return process.platform === "win32" ? `${command}.cmd` : command;
}

function runPrisma(args) {
  const result = spawnSync(getCommand("npx"), ["prisma", ...args], {
    cwd: backendRoot,
    stdio: "pipe",
    encoding: "utf8",
    env: {
      ...process.env,
      RUST_LOG: process.env.RUST_LOG || "schema_engine=trace",
      PRISMA_SCHEMA_ENGINE_LOG: process.env.PRISMA_SCHEMA_ENGINE_LOG || "stdout"
    }
  });

  if (result.status !== 0) {
    throw new Error(result.stderr || result.stdout || `Prisma command failed: ${args.join(" ")}`);
  }

  return result.stdout;
}

function main() {
  const migrationsPath = path.join(backendRoot, "prisma", "migrations");
  if (!fs.existsSync(migrationsPath)) {
    throw new Error("Expected committed Prisma migrations under backend/prisma/migrations.");
  }

  runPrisma(["db", "push", "--skip-generate"]);
  console.log("Database migration completed.");
}

main();
