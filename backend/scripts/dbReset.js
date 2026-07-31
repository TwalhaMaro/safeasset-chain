const { spawnSync } = require("child_process");
const path = require("path");

const backendRoot = path.join(__dirname, "..");

function getCommand(command) {
  return process.platform === "win32" ? `${command}.cmd` : command;
}

function runPrisma(args) {
  const result = spawnSync(getCommand("npx"), ["prisma", ...args], {
    cwd: backendRoot,
    stdio: "inherit",
    shell: process.platform === "win32",
    env: {
      ...process.env,
      RUST_LOG: process.env.RUST_LOG || "schema_engine=trace",
      PRISMA_SCHEMA_ENGINE_LOG: process.env.PRISMA_SCHEMA_ENGINE_LOG || "stdout"
    }
  });

  if (result.error) {
    console.error("Unable to launch Prisma for the local demo reset:", result.error);
    process.exit(1);
  }

  if (result.status !== 0) {
    process.exit(result.status || 1);
  }
}

runPrisma(["db", "push", "--force-reset", "--skip-generate"]);
runPrisma(["db", "seed"]);
