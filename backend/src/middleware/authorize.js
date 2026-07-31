const { AppError } = require("../utils/appError");

function authorize(...roles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError(401, "Authentication token is required.", "UNAUTHORIZED"));
    }

    if (!roles.includes(req.user.role)) {
      return next(new AppError(403, "You do not have permission for this action.", "FORBIDDEN"));
    }

    return next();
  };
}

module.exports = {
  authorize
};

