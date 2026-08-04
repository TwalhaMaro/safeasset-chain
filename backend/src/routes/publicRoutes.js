const { Router } = require("express");
const { validate } = require("../middleware/validate");
const { asyncHandler } = require("../utils/asyncHandler");
const { sendSuccess } = require("../utils/apiResponse");
const { getPublicAssetByCode } = require("../services/publicAssetService");
const { getPublicInspectionVerification } = require("../services/inspectionBlockchainService");
const { inspectionCodeParamSchema } = require("../validation/commonSchemas");

const router = Router();

router.get(
  "/assets/:assetCode",
  asyncHandler(async (req, res) => {
    return sendSuccess(res, await getPublicAssetByCode(req.params.assetCode));
  })
);

router.get(
  "/inspections/:inspectionCode/verification",
  validate(inspectionCodeParamSchema, "params"),
  asyncHandler(async (req, res) => {
    return sendSuccess(
      res,
      await getPublicInspectionVerification(req.params.inspectionCode)
    );
  })
);

module.exports = router;
