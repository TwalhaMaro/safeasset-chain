const { prisma } = require("../lib/prisma");
const { env } = require("../config/env");
const { AppError } = require("../utils/appError");
const {
  INSPECTION_CANONICAL_VERSION,
  prepareInspectionProofForVersion
} = require("../utils/proofHashing");
const { serializeInspection } = require("../utils/serializers");
const {
  readInspectionProof,
  verifyInspectionRecordingTransaction
} = require("./blockchainService");
const { logActivity } = require("./activityLogService");

async function loadInspection(id) {
  const inspection = await prisma.inspection.findUnique({
    where: { id },
    include: {
      asset: {
        include: {
          inspections: {
            orderBy: { inspectionDate: "desc" },
            take: 1
          }
        }
      },
      technician: true
    }
  });

  if (!inspection) {
    throw new AppError(404, "Inspection not found.", "INSPECTION_NOT_FOUND");
  }

  return inspection;
}

function buildInspectionProof(inspection) {
  return prepareInspectionProofForVersion(
    inspection,
    inspection.assetCodeSnapshot || inspection.asset?.assetCode,
    inspection.canonicalVersion || INSPECTION_CANONICAL_VERSION
  );
}

function normalizeHash(value) {
  if (!value) {
    return null;
  }

  return String(value).trim().toLowerCase();
}

async function runInspectionVerificationCheck(inspection, { persist = true } = {}) {
  const checkedAt = new Date();
  let currentHash = null;

  try {
    currentHash = normalizeHash(buildInspectionProof(inspection).recordHash);
  } catch (error) {
    return {
      inspectionId: inspection.id,
      inspectionCode: inspection.inspectionCode,
      currentHash: null,
      onChainHash: null,
      match: null,
      status: "UNAVAILABLE",
      blockchainStatus: inspection.blockchainStatus,
      transactionHash: inspection.transactionHash,
      blockNumber: inspection.blockNumber,
      checkedAt,
      reason: error.message.startsWith("Unsupported inspection canonical version:")
        ? "UNSUPPORTED_CANONICAL_VERSION"
        : "HASH_CALCULATION_FAILED"
    };
  }

  const baseResponse = {
    inspectionId: inspection.id,
    inspectionCode: inspection.inspectionCode,
    currentHash,
    onChainHash: null,
    match: null,
    status: "NOT_ANCHORED",
    blockchainStatus: inspection.blockchainStatus,
    transactionHash: inspection.transactionHash,
    blockNumber: inspection.blockNumber,
    checkedAt
  };

  if (!env.blockchainEnabled) {
    return {
      ...baseResponse,
      status: "UNAVAILABLE"
    };
  }

  let onChainProof;

  try {
    onChainProof = await readInspectionProof(inspection.inspectionCode);
  } catch {
    return {
      ...baseResponse,
      status: "UNAVAILABLE"
    };
  }

  if (!onChainProof) {
    if (persist) {
      await prisma.inspection.update({
        where: { id: inspection.id },
        data: {
          verificationStatus: "NOT_ANCHORED",
          verificationCheckedAt: checkedAt
        }
      });
    }

    return baseResponse;
  }

  const onChainHash = normalizeHash(onChainProof.recordHash);
  const match = currentHash === onChainHash;
  const status = match ? "VERIFIED" : "TAMPERED";

  if (persist) {
    await prisma.inspection.update({
      where: { id: inspection.id },
      data: {
        verificationStatus: status,
        verificationCheckedAt: checkedAt
      }
    });
  }

  return {
    ...baseResponse,
    onChainHash,
    match,
    status
  };
}

async function ensureInspectionPrepared(inspectionId) {
  const inspection = await loadInspection(inspectionId);

  if (inspection.recordHash && inspection.canonicalVersion) {
    return inspection;
  }

  const proof = buildInspectionProof(inspection);

  await prisma.inspection.update({
    where: { id: inspection.id },
    data: {
      assetCodeSnapshot: inspection.assetCodeSnapshot || inspection.asset.assetCode,
      canonicalVersion: proof.canonicalVersion,
      recordHash: proof.recordHash,
      blockchainStatus:
        inspection.blockchainStatus === "NOT_ANCHORED" ? "PENDING" : inspection.blockchainStatus
    }
  });

  return loadInspection(inspectionId);
}

async function confirmInspectionBlockchainProof(id, transactionHash, actor) {
  const inspection = await ensureInspectionPrepared(id);

  if (inspection.blockchainStatus === "CONFIRMED" && inspection.transactionHash) {
    throw new AppError(
      409,
      "This inspection has already been confirmed on Sepolia.",
      "INSPECTION_ALREADY_CONFIRMED"
    );
  }

  try {
    const verification = await verifyInspectionRecordingTransaction({
      transactionHash,
      inspectionCode: inspection.inspectionCode,
      assetCode: inspection.assetCodeSnapshot || inspection.asset.assetCode,
      recordHash: inspection.recordHash,
      condition: inspection.condition
    });

    const updatedInspection = await prisma.inspection.update({
      where: { id },
      data: {
        blockchainStatus: "CONFIRMED",
        transactionHash: verification.transactionHash,
        blockNumber: verification.blockNumber,
        chainId: verification.chainId,
        contractAddress: verification.contractAddress,
        walletAddress: verification.walletAddress,
        blockchainRecordedAt: verification.blockchainRecordedAt,
        verificationStatus: "NOT_CHECKED",
        verificationCheckedAt: null,
        blockchainError: null
      },
      include: {
        asset: {
          include: {
            inspections: {
              orderBy: { inspectionDate: "desc" },
              take: 1
            }
          }
        },
        technician: true
      }
    });

    await logActivity({
      userId: actor.id,
      action: "CONFIRM_INSPECTION_BLOCKCHAIN_PROOF",
      entityType: "Inspection",
      entityId: String(inspection.id),
      description: `Confirmed Sepolia proof for inspection ${inspection.inspectionCode}.`
    });

    return serializeInspection(updatedInspection);
  } catch (error) {
    await prisma.inspection.update({
      where: { id },
      data: {
        blockchainStatus: "FAILED",
        blockchainError: error.message
      }
    });

    throw error;
  }
}

async function retryInspectionBlockchainProof(id) {
  const inspection = await ensureInspectionPrepared(id);

  if (inspection.blockchainStatus === "CONFIRMED" && inspection.transactionHash) {
    throw new AppError(
      409,
      "Confirmed inspection proofs cannot be resubmitted.",
      "INSPECTION_ALREADY_CONFIRMED"
    );
  }

  const updatedInspection = await prisma.inspection.update({
    where: { id },
    data: {
      blockchainStatus: "PENDING",
      blockchainError: null
    },
    include: {
      asset: {
        include: {
          inspections: {
            orderBy: { inspectionDate: "desc" },
            take: 1
          }
        }
      },
      technician: true
    }
  });

  return {
    inspection: serializeInspection(updatedInspection),
    proof: {
      canonicalVersion: updatedInspection.canonicalVersion,
      recordHash: updatedInspection.recordHash,
      inspectionCode: updatedInspection.inspectionCode,
      assetCode: updatedInspection.assetCodeSnapshot || updatedInspection.asset.assetCode,
      condition: updatedInspection.condition
    }
  };
}

async function getInspectionVerification(id) {
  const inspection = await loadInspection(id);
  const verification = await runInspectionVerificationCheck(inspection);

  return {
    inspectionCode: verification.inspectionCode,
    currentHash: verification.currentHash,
    onChainHash: verification.onChainHash,
    match: verification.match,
    status: verification.status,
    blockchainStatus: verification.blockchainStatus,
    transactionHash: verification.transactionHash,
    blockNumber: verification.blockNumber,
    checkedAt: verification.checkedAt
  };
}

async function getPublicInspectionVerification(inspectionCode) {
  const normalizedCode = String(inspectionCode).trim().toUpperCase();
  const inspection = await prisma.inspection.findUnique({
    where: { inspectionCode: normalizedCode },
    include: { asset: true }
  });

  if (!inspection) {
    throw new AppError(404, "Inspection not found.", "INSPECTION_NOT_FOUND");
  }

  const verification = await runInspectionVerificationCheck(inspection);

  return {
    inspectionCode: verification.inspectionCode,
    assetCode: inspection.asset.assetCode,
    localHash: verification.currentHash,
    blockchainHash: verification.onChainHash,
    match: verification.match,
    status: verification.status,
    blockchainStatus: verification.blockchainStatus,
    transactionHash: verification.transactionHash,
    blockNumber: verification.blockNumber,
    checkedAt: verification.checkedAt,
    reason: verification.reason || null
  };
}

module.exports = {
  confirmInspectionBlockchainProof,
  retryInspectionBlockchainProof,
  getInspectionVerification,
  getPublicInspectionVerification,
  runInspectionVerificationCheck
};
