const { prisma } = require("../lib/prisma");
const { env } = require("../config/env");
const { AppError } = require("../utils/appError");
const {
  ASSET_CANONICAL_VERSION,
  prepareAssetProof,
  prepareAssetProofForVersion
} = require("../utils/proofHashing");
const { serializeAsset } = require("../utils/serializers");
const {
  readAssetProof,
  verifyAssetRegistrationTransaction
} = require("./blockchainService");
const { logActivity } = require("./activityLogService");

function normalizeHash(value) {
  return value ? String(value).toLowerCase() : null;
}

async function runAssetVerificationCheck(asset, { persist = true } = {}) {
  const checkedAt = new Date();
  let currentHash = null;

  try {
    currentHash = prepareAssetProofForVersion(
      asset,
      asset.canonicalVersion || ASSET_CANONICAL_VERSION
    ).metadataHash;
  } catch {
    return {
      assetId: asset.id,
      assetCode: asset.assetCode,
      currentHash: null,
      onChainHash: null,
      match: null,
      activeMatch: null,
      status: "UNAVAILABLE",
      blockchainStatus: asset.blockchainStatus,
      transactionHash: asset.transactionHash,
      blockNumber: asset.blockNumber,
      checkedAt,
      onChain: null,
      reason: "UNSUPPORTED_CANONICAL_VERSION"
    };
  }

  const baseResult = {
    assetId: asset.id,
    assetCode: asset.assetCode,
    currentHash,
    onChainHash: null,
    match: null,
    activeMatch: null,
    status: "UNAVAILABLE",
    blockchainStatus: asset.blockchainStatus,
    transactionHash: asset.transactionHash,
    blockNumber: asset.blockNumber,
    checkedAt,
    onChain: null
  };

  if (!env.blockchainEnabled) {
    return baseResult;
  }

  let onChain;

  try {
    onChain = await readAssetProof(asset.assetCode);
  } catch {
    return baseResult;
  }

  let status = "NOT_ANCHORED";
  let match = null;
  let activeMatch = null;

  if (onChain?.exists) {
    match = normalizeHash(onChain.metadataHash) === normalizeHash(currentHash);
    activeMatch = onChain.isActive === (asset.status !== "DECOMMISSIONED");
    status = match && activeMatch ? "VERIFIED" : "TAMPERED";
  }

  if (persist) {
    await prisma.asset.update({
      where: { id: asset.id },
      data: {
        verificationStatus: status,
        verificationCheckedAt: checkedAt
      }
    });
  }

  return {
    ...baseResult,
    onChainHash: onChain?.metadataHash || null,
    match,
    activeMatch,
    status,
    onChain: onChain || null
  };
}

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
        verificationStatus: "NOT_CHECKED",
        verificationCheckedAt: null,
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
  const verification = await runAssetVerificationCheck(asset, { persist: true });

  return {
    enabled: env.blockchainEnabled,
    assetId: asset.id,
    assetCode: asset.assetCode,
    expectedChainId: env.expectedChainId,
    contractAddress: env.contractAddress,
    local: {
      canonicalVersion: asset.canonicalVersion || ASSET_CANONICAL_VERSION,
      storedMetadataHash: asset.metadataHash,
      currentMetadataHash: verification.currentHash,
      blockchainStatus: asset.blockchainStatus,
      transactionHash: asset.transactionHash,
      verificationStatus: verification.status,
      verificationCheckedAt: verification.checkedAt,
      walletAddress: asset.walletAddress,
      blockchainRecordedAt: asset.blockchainRecordedAt
    },
    onChain: verification.onChain
  };
}

module.exports = {
  prepareAssetBlockchainProof,
  confirmAssetBlockchainProof,
  getAssetBlockchainStatus,
  runAssetVerificationCheck
};
