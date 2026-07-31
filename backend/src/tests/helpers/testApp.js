const fs = require("fs");
const path = require("path");

function ensureTestDatabase() {
  const backendRoot = path.join(__dirname, "..", "..", "..");
  const sourceDatabase = path.join(backendRoot, "prisma", "dev.db");
  const targetDatabase = path.join(backendRoot, "test.db");

  if (!fs.existsSync(sourceDatabase)) {
    throw new Error("Expected backend/dev.db to exist before running API tests.");
  }

  if (fs.existsSync(targetDatabase)) {
    fs.rmSync(targetDatabase, { force: true });
  }

  fs.copyFileSync(sourceDatabase, targetDatabase);
}

module.exports = {
  ensureTestDatabase
};
