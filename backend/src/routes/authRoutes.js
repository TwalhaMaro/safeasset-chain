const { Router } = require("express");
const { authenticate } = require("../middleware/auth");
const { validate } = require("../middleware/validate");
const { asyncHandler } = require("../utils/asyncHandler");
const { sendSuccess } = require("../utils/apiResponse");
const { loginSchema } = require("../validation/authSchemas");
const { login, getCurrentUser } = require("../services/authService");

const router = Router();

router.post(
  "/login",
  validate(loginSchema),
  asyncHandler(async (req, res) => {
    return sendSuccess(res, await login(req.body));
  })
);

router.get(
  "/me",
  authenticate,
  asyncHandler(async (req, res) => {
    return sendSuccess(res, await getCurrentUser(req.user.id));
  })
);

module.exports = router;

