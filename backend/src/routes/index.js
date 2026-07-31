const { Router } = require("express");
const healthRoutes = require("./healthRoutes");
const authRoutes = require("./authRoutes");
const dashboardRoutes = require("./dashboardRoutes");
const assetRoutes = require("./assetRoutes");
const inspectionRoutes = require("./inspectionRoutes");
const publicRoutes = require("./publicRoutes");
const userRoutes = require("./userRoutes");

const router = Router();

router.use("/health", healthRoutes);
router.use("/auth", authRoutes);
router.use("/dashboard", dashboardRoutes);
router.use("/assets", assetRoutes);
router.use("/inspections", inspectionRoutes);
router.use("/public", publicRoutes);
router.use("/users", userRoutes);

module.exports = router;

