const { prisma } = require("../lib/prisma");
const { env } = require("../config/env");
const { AppError } = require("../utils/appError");
const { deriveAssetStatus } = require("../utils/assetStatus");
const { runAssetVerificationCheck } = require("./assetBlockchainService");
const { runInspectionVerificationCheck } = require("./inspectionBlockchainService");

function explorerUrl(value, type) {
  return value ? `${env.sepoliaExplorerBaseUrl}/${type}/${value}` : null;
}

function publicVerificationDetails(verification, contractAddress) {
  return {
    currentHash: verification.currentHash,
    onChainHash: verification.onChainHash,
    match: verification.match,
    status: verification.status,
    blockchainStatus: verification.blockchainStatus,
    transactionHash: verification.transactionHash,
    transactionUrl: explorerUrl(verification.transactionHash, "tx"),
    blockNumber: verification.blockNumber,
    checkedAt: verification.checkedAt,
    network: "Sepolia",
    chainId: env.expectedChainId,
    contractAddress: contractAddress || env.contractAddress,
    contractUrl: explorerUrl(contractAddress || env.contractAddress, "address"),
    reason: verification.reason || null
  };
}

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
  const assetIntegrity = await runAssetVerificationCheck(asset, { persist: true });
  const latestInspectionIntegrity = latestInspection
    ? await runInspectionVerificationCheck(
        {
          ...latestInspection,
          asset
        },
        { persist: true }
      )
    : {
        inspectionCode: null,
        currentHash: null,
        onChainHash: null,
        match: null,
        status: "NOT_ANCHORED",
        blockchainStatus: "NOT_ANCHORED",
        transactionHash: null,
        blockNumber: null,
        checkedAt: new Date()
      };

  const integrityStatuses = [assetIntegrity.status];
  if (latestInspection) {
    integrityStatuses.push(latestInspectionIntegrity.status);
  }
  const status = integrityStatuses.includes("TAMPERED")
    ? "TAMPERED"
    : integrityStatuses.includes("UNAVAILABLE")
      ? "UNAVAILABLE"
      : integrityStatuses.includes("NOT_ANCHORED")
        ? "NOT_ANCHORED"
        : "VERIFIED";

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
    recentInspections,
    integrity: {
      status,
      asset: publicVerificationDetails(assetIntegrity, asset.contractAddress),
      latestInspection: publicVerificationDetails(
        latestInspectionIntegrity,
        latestInspection?.contractAddress
      )
    }
  };
}

module.exports = {
  getPublicAssetByCode
};
