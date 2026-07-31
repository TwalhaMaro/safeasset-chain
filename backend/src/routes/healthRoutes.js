const { Router } = require("express");
const { sendSuccess } = require("../utils/apiResponse");

const router = Router();

router.get("/", (_req, res) =>
  sendSuccess(res, {
    status: "ok",
    service: "safeasset-chain-backend"
  })
);

module.exports = router;

