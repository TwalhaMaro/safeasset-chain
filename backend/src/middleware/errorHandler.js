const { Prisma } = require("@prisma/client");
const { AppError } = require("../utils/appError");
const { sendError } = require("../utils/apiResponse");

function errorHandler(error, _req, res, _next) {
  if (error instanceof AppError) {
    return sendError(
      res,
      error.statusCode,
      error.message,
      error.code,
      error.details
    );
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    return sendError(res, 400, "Database operation failed.", "DATABASE_ERROR");
  }

  console.error(error);
  return sendError(res, 500, "An unexpected error occurred.", "INTERNAL_SERVER_ERROR");
}

module.exports = {
  errorHandler
};

