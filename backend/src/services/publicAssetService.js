const { prisma } = require("../lib/prisma");
const { AppError } = require("../utils/appError");
const { deriveAssetStatus } = require("../utils/assetStatus");

async function getPublicAssetByCode(assetCode) {
  const normalizedCode = String(assetCode).toUpperCase();
  const asset = await prisma.asset.findUnique({
    where: { assetCode: normalizedCode },
    include: {
      inspections: {
        orderBy: { inspectionDate: "desc" },
        take: 5
      }
    }
  });

  if (!asset) {
    throw new AppError(404, "Asset not found.", "ASSET_NOT_FOUND");
  }

  const latestInspection = asset.inspections[0];
  const recentInspections = asset.inspections.map((inspection) => ({
    inspectionCode: inspection.inspectionCode,
    inspectionDate: inspection.inspectionDate,
    condition: inspection.condition,
    nextInspectionDate: inspection.nextInspectionDate
  }));

  return {
    assetCode: asset.assetCode,
    name: asset.name,
    category: asset.category,
    manufacturer: asset.manufacturer,
    serialNumber: asset.serialNumber,
    department: asset.department,
    location: asset.location,
    installationDate: asset.installationDate,
    status: deriveAssetStatus(asset),
    description: asset.description,
    latestInspection: latestInspection
      ? {
          inspectionCode: latestInspection.inspectionCode,
          inspectionDate: latestInspection.inspectionDate,
          condition: latestInspection.condition,
          nextInspectionDate: latestInspection.nextInspectionDate
        }
      : null,
    recentInspections
  };
}

module.exports = {
  getPublicAssetByCode
};
