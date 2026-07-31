const { deriveAssetStatus } = require("./assetStatus");

function serializeUser(user) {
  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    role: user.role,
    active: user.active,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt
  };
}

function serializeInspection(inspection) {
  return {
    id: inspection.id,
    inspectionCode: inspection.inspectionCode,
    assetId: inspection.assetId,
    technicianId: inspection.technicianId,
    inspectionDate: inspection.inspectionDate,
    condition: inspection.condition,
    actionTaken: inspection.actionTaken,
    recommendations: inspection.recommendations,
    notes: inspection.notes,
    nextInspectionDate: inspection.nextInspectionDate,
    createdAt: inspection.createdAt,
    updatedAt: inspection.updatedAt,
    ...(inspection.asset
      ? {
          asset: {
            id: inspection.asset.id,
            assetCode: inspection.asset.assetCode,
            name: inspection.asset.name,
            status: deriveAssetStatus(inspection.asset)
          }
        }
      : {}),
    ...(inspection.technician
      ? {
          technician: serializeUser(inspection.technician)
        }
      : {})
  };
}

function serializeAsset(asset) {
  const latestInspection = asset.latestInspection || asset.inspections?.[0] || null;

  return {
    id: asset.id,
    assetCode: asset.assetCode,
    name: asset.name,
    category: asset.category,
    serialNumber: asset.serialNumber,
    manufacturer: asset.manufacturer,
    department: asset.department,
    location: asset.location,
    installationDate: asset.installationDate,
    status: deriveAssetStatus({
      ...asset,
      latestInspection
    }),
    description: asset.description,
    createdById: asset.createdById,
    createdAt: asset.createdAt,
    updatedAt: asset.updatedAt,
    ...(asset.createdBy ? { createdBy: serializeUser(asset.createdBy) } : {}),
    ...(latestInspection
      ? {
          latestInspection: {
            id: latestInspection.id,
            inspectionCode: latestInspection.inspectionCode,
            inspectionDate: latestInspection.inspectionDate,
            condition: latestInspection.condition,
            nextInspectionDate: latestInspection.nextInspectionDate
          }
        }
      : {}),
    ...(asset.inspections
      ? { inspections: asset.inspections.map(serializeInspection) }
      : {})
  };
}

function serializeActivityLog(log) {
  return {
    id: log.id,
    action: log.action,
    entityType: log.entityType,
    entityId: log.entityId,
    description: log.description,
    createdAt: log.createdAt,
    user: log.user ? serializeUser(log.user) : undefined
  };
}

module.exports = {
  serializeUser,
  serializeAsset,
  serializeInspection,
  serializeActivityLog
};

