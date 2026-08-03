const { Router } = require("express");
const { authenticate } = require("../middleware/auth");
const { authorize } = require("../middleware/authorize");
const { validate } = require("../middleware/validate");
const { asyncHandler } = require("../utils/asyncHandler");
const { sendSuccess } = require("../utils/apiResponse");
const { idParamSchema } = require("../validation/commonSchemas");
const { walletPayloadSchema } = require("../validation/blockchainSchemas");
const { userCreateSchema, userStatusSchema } = require("../validation/userSchemas");
const {
  listUsers,
  createUser,
  updateUserStatus,
  updateUserWallet,
  getUserWalletStatus
} = require("../services/userService");

const router = Router();

router.use(authenticate);
router.use(authorize("ADMIN"));

router.get(
  "/",
  asyncHandler(async (req, res) => {
    return sendSuccess(res, await listUsers(req.query));
  })
);

router.post(
  "/",
  validate(userCreateSchema),
  asyncHandler(async (req, res) => {
    return sendSuccess(res, await createUser(req.body, req.user), 201);
  })
);

router.patch(
  "/:id/status",
  validate(idParamSchema, "params"),
  validate(userStatusSchema),
  asyncHandler(async (req, res) => {
    return sendSuccess(res, await updateUserStatus(req.params.id, req.body.active, req.user));
  })
);

router.post(
  "/:id/wallet",
  validate(idParamSchema, "params"),
  validate(walletPayloadSchema),
  asyncHandler(async (req, res) => {
    return sendSuccess(res, await updateUserWallet(req.params.id, req.body.walletAddress, req.user));
  })
);

router.get(
  "/:id/wallet-status",
  validate(idParamSchema, "params"),
  asyncHandler(async (req, res) => {
    return sendSuccess(res, await getUserWalletStatus(req.params.id));
  })
);

module.exports = router;
