const app = require("./app");
const { env } = require("./config/env");
const { prisma } = require("./lib/prisma");

const server = app.listen(env.port, () => {
  console.log(`SafeAsset Chain backend listening on port ${env.port}`);
});

server.on("error", (error) => {
  console.error("SafeAsset Chain backend failed to start:", error);
  process.exit(1);
});

let isShuttingDown = false;

async function shutdown(signal, exitCode = 0) {
  if (isShuttingDown) {
    return;
  }

  isShuttingDown = true;
  console.log(`Received ${signal}. Shutting down SafeAsset Chain backend...`);

  server.close(async (error) => {
    try {
      await prisma.$disconnect();
    } catch (disconnectError) {
      console.error("Failed to disconnect Prisma cleanly:", disconnectError);
    }

    if (error) {
      console.error("Backend shutdown encountered an error:", error);
      process.exit(1);
      return;
    }

    process.exit(exitCode);
  });
}

process.on("SIGINT", () => {
  shutdown("SIGINT");
});

process.on("SIGTERM", () => {
  shutdown("SIGTERM");
});

process.on("SIGBREAK", () => {
  shutdown("SIGBREAK");
});

process.on("unhandledRejection", (reason) => {
  console.error("Unhandled promise rejection:", reason);
  shutdown("unhandledRejection", 1);
});

process.on("uncaughtException", (error) => {
  console.error("Uncaught exception:", error);
  shutdown("uncaughtException", 1);
});
