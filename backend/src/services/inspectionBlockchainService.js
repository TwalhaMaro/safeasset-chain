const { prisma } = require("../lib/prisma");
const { env } = require("../config/env");
const { AppError } = require("../utils/appError");
const { prepareInspectionProof } = require("../utils/proofHashing");
const { serializeInspection } = require("../utils/serializers");
const {
  readInspectionProof,
  verifyInspectionHash,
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
  return prepareInspectionProof(
    inspection,
    inspection.assetCodeSnapshot || inspection.asset?.assetCode
  );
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
        verificationStatus: verification.verificationStatus,
        verificationCheckedAt: verification.verificationCheckedAt,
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
  const inspection = await ensureInspectionPrepared(id);
  const currentProof = buildInspectionProof(inspection);
  const storedHash = inspection.recordHash;
  const localHashMatchesStored = currentProof.recordHash === storedHash;

  let verificationStatus = inspection.verificationStatus;
  let onChain = null;

  if (!env.blockchainEnabled) {
    verificationStatus = localHashMatchesStored ? "UNAVAILABLE" : "TAMPERED";
  } else {
    try {
      onChain = await readInspectionProof(inspection.inspectionCode);
      if (!onChain && inspection.blockchainStatus === "CONFIRMED") {
        verificationStatus = "TAMPERED";
      } else if (!onChain) {
        verificationStatus = localHashMatchesStored ? "NOT_CHECKED" : "TAMPERED";
      } else {
        const onChainMatchesCurrent = await verifyInspectionHash(
          inspection.inspectionCode,
          currentProof.recordHash
        );
        verificationStatus =
          localHashMatchesStored &&
          String(onChain.recordHash).toLowerCase() === String(storedHash).toLowerCase() &&
          onChainMatchesCurrent
            ? "VERIFIED"
            : "TAMPERED";
      }
    } catch {
      verificationStatus = localHashMatchesStored ? "UNAVAILABLE" : "TAMPERED";
    }
  }

  const verificationCheckedAt = new Date();
  await prisma.inspection.update({
    where: { id },
    data: {
      verificationStatus,
      verificationCheckedAt
    }
  });

  return {
    inspectionId: inspection.id,
    inspectionCode: inspection.inspectionCode,
    canonicalVersion: inspection.canonicalVersion || currentProof.canonicalVersion,
    storedRecordHash: storedHash,
    currentRecordHash: currentProof.recordHash,
    localHashMatchesStored,
    blockchainStatus: inspection.blockchainStatus,
    verificationStatus,
    verificationCheckedAt,
    onChain
  };
}

module.exports = {
  confirmInspectionBlockchainProof,
  retryInspectionBlockchainProof,
  getInspectionVerification
};
