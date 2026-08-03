const { Router } = require("express");
const { authenticate } = require("../middleware/auth");
const { authorize } = require("../middleware/authorize");
const { validate } = require("../middleware/validate");
const { asyncHandler } = require("../utils/asyncHandler");
const { sendSuccess } = require("../utils/apiResponse");
const { idParamSchema } = require("../validation/commonSchemas");
const { blockchainTransactionSchema } = require("../validation/blockchainSchemas");
const {
  assetPayloadSchema,
  assetUpdateSchema,
  assetStatusSchema,
  assetQuerySchema
} = require("../validation/assetSchemas");
const {
  listAssets,
  getAssetById,
  createAsset,
  updateAsset,
  updateAssetStatus,
  deleteAsset,
  getAssetInspectionHistory
} = require("../services/assetService");
const {
  prepareAssetBlockchainProof,
  confirmAssetBlockchainProof,
  getAssetBlockchainStatus
} = require("../services/assetBlockchainService");

const router = Router();

router.use(authenticate);

router.get(
  "/",
  validate(assetQuerySchema, "query"),
  asyncHandler(async (req, res) => {
    return sendSuccess(res, await listAssets(req.query));
  })
);

router.post(
  "/",
  authorize("ADMIN"),
  validate(assetPayloadSchema),
  asyncHandler(async (req, res) => {
    return sendSuccess(res, await createAsset(req.body, req.user), 201);
  })
);

router.get(
  "/:id",
  validate(idParamSchema, "params"),
  asyncHandler(async (req, res) => {
    return sendSuccess(res, await getAssetById(req.params.id));
  })
);

router.post(
  "/:id/blockchain/prepare",
  authorize("ADMIN"),
  validate(idParamSchema, "params"),
  asyncHandler(async (req, res) => {
    return sendSuccess(res, await prepareAssetBlockchainProof(req.params.id));
  })
);

router.post(
  "/:id/blockchain/confirm",
  authorize("ADMIN"),
  validate(idParamSchema, "params"),
  validate(blockchainTransactionSchema),
  asyncHandler(async (req, res) => {
    return sendSuccess(
      res,
      await confirmAssetBlockchainProof(req.params.id, req.body.transactionHash, req.user)
    );
  })
);

router.get(
  "/:id/blockchain/status",
  validate(idParamSchema, "params"),
  asyncHandler(async (req, res) => {
    return sendSuccess(res, await getAssetBlockchainStatus(req.params.id));
  })
);

router.put(
  "/:id",
  authorize("ADMIN"),
  validate(idParamSchema, "params"),
  validate(assetUpdateSchema),
  asyncHandler(async (req, res) => {
    return sendSuccess(res, await updateAsset(req.params.id, req.body, req.user));
  })
);

router.patch(
  "/:id/status",
  authorize("ADMIN"),
  validate(idParamSchema, "params"),
  validate(assetStatusSchema),
  asyncHandler(async (req, res) => {
    return sendSuccess(res, await updateAssetStatus(req.params.id, req.body.status, req.user));
  })
);

router.delete(
  "/:id",
  authorize("ADMIN"),
  validate(idParamSchema, "params"),
  asyncHandler(async (req, res) => {
    return sendSuccess(res, await deleteAsset(req.params.id, req.user));
  })
);

router.get(
  "/:id/inspections",
  validate(idParamSchema, "params"),
  asyncHandler(async (req, res) => {
    return sendSuccess(res, await getAssetInspectionHistory(req.params.id, req.query));
  })
);

module.exports = router;
