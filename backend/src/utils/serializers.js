const { deriveAssetStatus } = require("./assetStatus");
const { env } = require("../config/env");

function buildExplorerLink(hash, type = "tx") {
  if (!hash) {
    return null;
  }

  return `${env.sepoliaExplorerBaseUrl}/${type}/${hash}`;
}

function serializeBlockchainProof(entity, hashFieldName) {
  return {
    enabled: env.blockchainEnabled,
    canonicalVersion: entity.canonicalVersion,
    hash: entity[hashFieldName] || null,
    status: entity.blockchainStatus || "NOT_ANCHORED",
    transactionHash: entity.transactionHash || null,
    transactionUrl: buildExplorerLink(entity.transactionHash),
    blockNumber: entity.blockNumber ?? null,
    chainId: entity.chainId ?? null,
    contractAddress: entity.contractAddress || null,
    contractUrl: buildExplorerLink(entity.contractAddress, "address"),
    walletAddress: entity.walletAddress || null,
    blockchainRecordedAt: entity.blockchainRecordedAt || null,
    verificationStatus: entity.verificationStatus || "NOT_CHECKED",
    verificationCheckedAt: entity.verificationCheckedAt || null,
    blockchainError: entity.blockchainError || null
  };
}

function serializeUser(user) {
  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    role: user.role,
    active: user.active,
    walletAddress: user.walletAddress || null,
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
    assetCodeSnapshot: inspection.assetCodeSnapshot || inspection.asset?.assetCode || null,
    blockchain: serializeBlockchainProof(inspection, "recordHash"),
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
    blockchain: serializeBlockchainProof(asset, "metadataHash"),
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
