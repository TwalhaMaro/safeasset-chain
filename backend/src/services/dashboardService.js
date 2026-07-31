const { prisma } = require("../lib/prisma");
const { deriveAssetStatus } = require("../utils/assetStatus");
const { serializeActivityLog } = require("../utils/serializers");

async function getSummary() {
  const assets = await prisma.asset.findMany({
    include: {
      inspections: {
        orderBy: { inspectionDate: "desc" },
        take: 1
      }
    }
  });

  const totalInspections = await prisma.inspection.count();

  const summary = {
    totalAssets: assets.length,
    safeAssets: 0,
    warningAssets: 0,
    unsafeAssets: 0,
    overdueAssets: 0,
    decommissionedAssets: 0,
    totalInspections,
    upcomingInspections: 0
  };

  const upcomingWindow = Date.now() + 30 * 24 * 60 * 60 * 1000;

  for (const asset of assets) {
    const status = deriveAssetStatus(asset);

    if (status === "SAFE") summary.safeAssets += 1;
    if (status === "WARNING") summary.warningAssets += 1;
    if (status === "UNSAFE") summary.unsafeAssets += 1;
    if (status === "OVERDUE") summary.overdueAssets += 1;
    if (status === "DECOMMISSIONED") summary.decommissionedAssets += 1;

    const nextInspectionDate = asset.inspections[0]?.nextInspectionDate;
    if (nextInspectionDate) {
      const time = new Date(nextInspectionDate).getTime();
      if (time >= Date.now() && time <= upcomingWindow) {
        summary.upcomingInspections += 1;
      }
    }
  }

  return summary;
}

async function getRecentActivity() {
  const logs = await prisma.activityLog.findMany({
    include: {
      user: true
    },
    orderBy: { createdAt: "desc" },
    take: 20
  });

  return logs.map(serializeActivityLog);
}

module.exports = {
  getSummary,
  getRecentActivity
};

