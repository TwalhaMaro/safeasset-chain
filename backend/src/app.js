const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const routes = require("./routes");
const { notFound } = require("./middleware/notFound");
const { errorHandler } = require("./middleware/errorHandler");
const { env } = require("./config/env");

const app = express();

function isTrustedLocalDevelopmentOrigin(origin) {
  if (env.nodeEnv === "production") {
    return false;
  }

  return /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin);
}

app.use(helmet());
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || env.corsOrigin === "*") {
        callback(null, true);
        return;
      }

      if (env.corsOrigin.includes(origin)) {
        callback(null, true);
        return;
      }

      if (isTrustedLocalDevelopmentOrigin(origin)) {
        callback(null, true);
        return;
      }

      callback(new Error(`Origin ${origin} is not allowed by CORS.`));
    }
  })
);
app.use(morgan("dev"));
app.use(express.json());

app.use("/api", routes);
app.use(notFound);
app.use(errorHandler);

module.exports = app;
