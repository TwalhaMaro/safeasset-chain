const { Router } = require("express");
const { asyncHandler } = require("../utils/asyncHandler");
const { sendSuccess } = require("../utils/apiResponse");
const { getPublicAssetByCode } = require("../services/publicAssetService");

const router = Router();

router.get(
  "/assets/:assetCode",
  asyncHandler(async (req, res) => {
    return sendSuccess(res, await getPublicAssetByCode(req.params.assetCode));
  })
);

module.exports = router;

