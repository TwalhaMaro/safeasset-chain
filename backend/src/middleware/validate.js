const { z } = require("zod");
const { AppError } = require("../utils/appError");

function validate(schema, source = "body") {
  return (req, _res, next) => {
    const result = schema.safeParse(req[source]);

    if (!result.success) {
      return next(
        new AppError(400, "Validation failed.", "VALIDATION_ERROR", z.treeifyError(result.error))
      );
    }

    req[source] = result.data;
    return next();
  };
}

module.exports = {
  validate
};

