import {
  confirmAssetBlockchainProof,
  prepareAssetBlockchainProof
} from "@/api/assets";
import {
  confirmInspectionBlockchainProof
} from "@/api/inspections";
import {
  registerAssetOnChain,
  recordInspectionOnChain
} from "@/lib/blockchain";

async function tryConfirmInspectionFailure(inspectionId, transactionHash) {
  if (!transactionHash) {
    return;
  }

  try {
    await confirmInspectionBlockchainProof(inspectionId, { transactionHash });
  } catch {
    // The backend stores failure details when verification rejects the receipt.
  }
}

async function tryConfirmAssetFailure(assetId, transactionHash) {
  if (!transactionHash) {
    return;
  }

  try {
    await confirmAssetBlockchainProof(assetId, { transactionHash });
  } catch {
    // The backend stores failure details when verification rejects the receipt.
  }
}

export async function anchorAssetProof(assetId, onStep) {
  onStep?.("Preparing the local asset proof.");
  const prepared = await prepareAssetBlockchainProof(assetId);

  let transaction = null;

  try {
    onStep?.("Requesting Sepolia asset registration in MetaMask.");
    transaction = await registerAssetOnChain(
      prepared.asset.assetCode,
      prepared.proof.metadataHash
    );

    onStep?.("Waiting for Sepolia confirmation.");
    await transaction.wait();

    onStep?.("Verifying the confirmed receipt with the backend.");
    const asset = await confirmAssetBlockchainProof(assetId, {
      transactionHash: transaction.hash
    });

    return {
      asset,
      transactionHash: transaction.hash
    };
  } catch (error) {
    await tryConfirmAssetFailure(assetId, transaction?.hash);
    throw error;
  }
}

export async function anchorInspectionProof(inspectionId, proof, onStep) {
  let transaction = null;

  try {
    onStep?.("Requesting Sepolia inspection proof in MetaMask.");
    transaction = await recordInspectionOnChain(
      proof.inspectionCode,
      proof.assetCode,
      proof.recordHash,
      proof.condition
    );

    onStep?.("Waiting for Sepolia confirmation.");
    await transaction.wait();

    onStep?.("Verifying the confirmed receipt with the backend.");
    const inspection = await confirmInspectionBlockchainProof(inspectionId, {
      transactionHash: transaction.hash
    });

    return {
      inspection,
      transactionHash: transaction.hash
    };
  } catch (error) {
    await tryConfirmInspectionFailure(inspectionId, transaction?.hash);
    throw error;
  }
}
