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
  nodeEnv: process.env.NODE_ENV || "development"
};

module.exports = {
  env
};
