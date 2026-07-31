const { sendError } = require("../utils/apiResponse");

function notFound(_req, res) {
  return sendError(res, 404, "Resource not found.", "NOT_FOUND");
}

module.exports = {
  notFound
};

