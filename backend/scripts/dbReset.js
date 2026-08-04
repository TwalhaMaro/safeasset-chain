const readline = require("readline");
const { spawnSync } = require("child_process");
const path = require("path");
const { env } = require("../src/config/env");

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
    throw result.error;
  }
  if (result.status !== 0) {
    throw new Error(`Prisma exited with status ${result.status || 1}.`);
  }
}

function ask(question) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer.trim());
    });
  });
}

async function main() {
  if (!String(env.databaseUrl).startsWith("file:")) {
    throw new Error("demo:reset is restricted to a local SQLite DATABASE_URL beginning with file:.");
  }

  console.log("SafeAsset Chain local demonstration reset");
  console.log("WARNING: This permanently deletes and reseeds the configured local SQLite database.");
  console.log("Sepolia records are immutable and will not be deleted or modified.");
  console.log("Reseeded inspection codes will differ from proofs already recorded on Sepolia.");
  console.log("");

  if (!process.argv.includes("--yes")) {
    const confirmation = await ask('Type "RESET" to continue: ');
    if (confirmation !== "RESET") {
      console.log("Cancelled. The local database was not changed.");
      return;
    }
  }

  runPrisma(["db", "push", "--force-reset", "--skip-generate"]);
  runPrisma(["db", "seed"]);

  console.log("");
  console.log("Local demonstration database reset and reseeded successfully.");
  console.log("Use the newly generated inspection codes for any repeated Sepolia demonstration.");
  console.log("Existing on-chain proofs remain available but cannot be removed or reused.");
}

if (require.main === module) {
  main().catch((error) => {
    console.error("Demonstration reset failed:", error.message);
    process.exitCode = 1;
  });
}

module.exports = {
  main
};
