const { Router } = require("express");
const { authenticate } = require("../middleware/auth");
const { authorize } = require("../middleware/authorize");
const { validate } = require("../middleware/validate");
const { asyncHandler } = require("../utils/asyncHandler");
const { sendSuccess } = require("../utils/apiResponse");
const { idParamSchema } = require("../validation/commonSchemas");
const { blockchainTransactionSchema } = require("../validation/blockchainSchemas");
const {
  inspectionPayloadSchema,
  inspectionQuerySchema
} = require("../validation/inspectionSchemas");
const {
  listInspections,
  getInspectionById,
  createInspection
} = require("../services/inspectionService");
const {
  confirmInspectionBlockchainProof,
  retryInspectionBlockchainProof,
  getInspectionVerification
} = require("../services/inspectionBlockchainService");

const router = Router();

router.use(authenticate);
router.use(authorize("ADMIN", "TECHNICIAN"));

router.get(
  "/",
  validate(inspectionQuerySchema, "query"),
  asyncHandler(async (req, res) => {
    return sendSuccess(res, await listInspections(req.query));
  })
);

router.post(
  "/",
  validate(inspectionPayloadSchema),
  asyncHandler(async (req, res) => {
    return sendSuccess(res, await createInspection(req.body, req.user), 201);
  })
);

router.get(
  "/:id",
  validate(idParamSchema, "params"),
  asyncHandler(async (req, res) => {
    return sendSuccess(res, await getInspectionById(req.params.id));
  })
);

router.post(
  "/:id/blockchain/confirm",
  validate(idParamSchema, "params"),
  validate(blockchainTransactionSchema),
  asyncHandler(async (req, res) => {
    return sendSuccess(
      res,
      await confirmInspectionBlockchainProof(req.params.id, req.body.transactionHash, req.user)
    );
  })
);

router.post(
  "/:id/blockchain/retry",
  validate(idParamSchema, "params"),
  asyncHandler(async (req, res) => {
    return sendSuccess(res, await retryInspectionBlockchainProof(req.params.id));
  })
);

router.get(
  "/:id/verification",
  validate(idParamSchema, "params"),
  asyncHandler(async (req, res) => {
    return sendSuccess(res, await getInspectionVerification(req.params.id));
  })
);

module.exports = router;
