const { Router } = require("express");
const { authenticate } = require("../middleware/auth");
const { authorize } = require("../middleware/authorize");
const { asyncHandler } = require("../utils/asyncHandler");
const { sendSuccess } = require("../utils/apiResponse");
const { getSummary, getRecentActivity } = require("../services/dashboardService");

const router = Router();

router.use(authenticate);
router.use(authorize("ADMIN", "TECHNICIAN"));

router.get(
  "/summary",
  asyncHandler(async (_req, res) => {
    return sendSuccess(res, await getSummary());
  })
);

router.get(
  "/recent-activity",
  asyncHandler(async (req, res) => {
    return sendSuccess(res, await getRecentActivity());
  })
);

module.exports = router;
