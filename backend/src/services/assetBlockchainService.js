const { prisma } = require("../lib/prisma");
const { env } = require("../config/env");
const { AppError } = require("../utils/appError");
const { prepareAssetProof } = require("../utils/proofHashing");
const { serializeAsset } = require("../utils/serializers");
const {
  readAssetProof,
  verifyAssetRegistrationTransaction
} = require("./blockchainService");
const { logActivity } = require("./activityLogService");

async function loadAsset(id) {
  const asset = await prisma.asset.findUnique({
    where: { id },
    include: {
      createdBy: true,
      inspections: {
        orderBy: { inspectionDate: "desc" },
        take: 1
      }
    }
  });

  if (!asset) {
    throw new AppError(404, "Asset not found.", "ASSET_NOT_FOUND");
  }

  return asset;
}

async function prepareAssetBlockchainProof(id) {
  const asset = await loadAsset(id);

  if (asset.blockchainStatus === "CONFIRMED" && asset.transactionHash) {
    throw new AppError(
      409,
      "This asset has already been anchored on Sepolia.",
      "ASSET_ALREADY_ANCHORED"
    );
  }

  if (env.blockchainEnabled) {
    const onChainProof = await readAssetProof(asset.assetCode);
    if (onChainProof) {
      throw new AppError(
        409,
        "This asset code already exists on the deployed SafeAssetRegistry contract.",
        "ASSET_ALREADY_REGISTERED_ON_CHAIN"
      );
    }
  }

  const proof = prepareAssetProof(asset);
  const updatedAsset = await prisma.asset.update({
    where: { id },
    data: {
      canonicalVersion: proof.canonicalVersion,
      metadataHash: proof.metadataHash,
      blockchainStatus: "PENDING",
      blockchainError: null,
      verificationStatus: "NOT_CHECKED",
      verificationCheckedAt: null
    },
    include: {
      createdBy: true,
      inspections: {
        orderBy: { inspectionDate: "desc" },
        take: 1
      }
    }
  });

  return {
    asset: serializeAsset(updatedAsset),
    proof: {
      canonicalVersion: proof.canonicalVersion,
      metadataHash: proof.metadataHash,
      payload: proof.canonicalPayload
    }
  };
}

async function confirmAssetBlockchainProof(id, transactionHash, actor) {
  const asset = await loadAsset(id);
  const proof =
    asset.metadataHash && asset.canonicalVersion
      ? { canonicalVersion: asset.canonicalVersion, metadataHash: asset.metadataHash }
      : prepareAssetProof(asset);

  if (asset.blockchainStatus === "CONFIRMED" && asset.transactionHash) {
    throw new AppError(
      409,
      "This asset has already been confirmed on Sepolia.",
      "ASSET_ALREADY_CONFIRMED"
    );
  }

  try {
    const verification = await verifyAssetRegistrationTransaction({
      transactionHash,
      assetCode: asset.assetCode,
      metadataHash: proof.metadataHash
    });

    const updatedAsset = await prisma.asset.update({
      where: { id },
      data: {
        canonicalVersion: proof.canonicalVersion,
        metadataHash: proof.metadataHash,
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
        createdBy: true,
        inspections: {
          orderBy: { inspectionDate: "desc" },
          take: 1
        }
      }
    });

    await logActivity({
      userId: actor.id,
      action: "CONFIRM_ASSET_BLOCKCHAIN_PROOF",
      entityType: "Asset",
      entityId: asset.id,
      description: `Confirmed Sepolia asset proof for ${asset.assetCode}.`
    });

    return serializeAsset(updatedAsset);
  } catch (error) {
    await prisma.asset.update({
      where: { id },
      data: {
        canonicalVersion: proof.canonicalVersion,
        metadataHash: proof.metadataHash,
        blockchainStatus: "FAILED",
        blockchainError: error.message
      }
    });

    throw error;
  }
}

async function getAssetBlockchainStatus(id) {
  const asset = await loadAsset(id);
  const currentProof = prepareAssetProof(asset);

  if (!env.blockchainEnabled) {
    return {
      enabled: false,
      assetId: asset.id,
      assetCode: asset.assetCode,
      expectedChainId: env.expectedChainId,
      contractAddress: env.contractAddress,
      local: {
        canonicalVersion: asset.canonicalVersion || currentProof.canonicalVersion,
        storedMetadataHash: asset.metadataHash,
        currentMetadataHash: currentProof.metadataHash,
        blockchainStatus: asset.blockchainStatus,
        verificationStatus: "UNAVAILABLE"
      },
      onChain: null
    };
  }

  let verificationStatus = asset.verificationStatus;
  let onChain = null;

  try {
    onChain = await readAssetProof(asset.assetCode);
    if (onChain) {
      const hashMatches =
        String(onChain.metadataHash).toLowerCase() === String(currentProof.metadataHash).toLowerCase();
      const activeMatches = onChain.isActive === (asset.status !== "DECOMMISSIONED");
      verificationStatus = hashMatches && activeMatches ? "VERIFIED" : "TAMPERED";
    } else if (asset.blockchainStatus === "CONFIRMED") {
      verificationStatus = "TAMPERED";
    } else {
      verificationStatus = "NOT_CHECKED";
    }
  } catch {
    verificationStatus = "UNAVAILABLE";
  }

  await prisma.asset.update({
    where: { id },
    data: {
      verificationStatus,
      verificationCheckedAt: new Date()
    }
  });

  return {
    enabled: true,
    assetId: asset.id,
    assetCode: asset.assetCode,
    expectedChainId: env.expectedChainId,
    contractAddress: env.contractAddress,
    local: {
      canonicalVersion: asset.canonicalVersion || currentProof.canonicalVersion,
      storedMetadataHash: asset.metadataHash,
      currentMetadataHash: currentProof.metadataHash,
      blockchainStatus: asset.blockchainStatus,
      transactionHash: asset.transactionHash,
      verificationStatus,
      verificationCheckedAt: new Date(),
      walletAddress: asset.walletAddress,
      blockchainRecordedAt: asset.blockchainRecordedAt
    },
    onChain
  };
}

module.exports = {
  prepareAssetBlockchainProof,
  confirmAssetBlockchainProof,
  getAssetBlockchainStatus
};
