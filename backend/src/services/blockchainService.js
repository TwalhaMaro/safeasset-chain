const path = require("path");
const {
  Contract,
  JsonRpcProvider,
  getAddress,
  isAddress
} = require("ethers");
const { env } = require("../config/env");
const { AppError } = require("../utils/appError");

const contractAbi = require(path.join(
  __dirname,
  "..",
  "..",
  "..",
  "blockchain",
  "abi",
  "SafeAssetRegistry.abi.json"
));

const transactionHashPattern = /^0x[a-fA-F0-9]{64}$/;
let providerInstance = null;
let contractInstance = null;

function assertBlockchainConfigured() {
  if (!env.blockchainEnabled) {
    throw new AppError(
      503,
      "Sepolia verification is not configured on the backend.",
      "BLOCKCHAIN_UNAVAILABLE"
    );
  }
}

function normalizeWalletAddress(walletAddress) {
  if (!walletAddress || !isAddress(walletAddress)) {
    throw new AppError(400, "Enter a valid Ethereum wallet address.", "INVALID_WALLET_ADDRESS");
  }

  return getAddress(walletAddress);
}

function validateTransactionHash(transactionHash) {
  if (!transactionHashPattern.test(String(transactionHash || ""))) {
    throw new AppError(400, "Enter a valid Ethereum transaction hash.", "INVALID_TRANSACTION_HASH");
  }
}

function getProvider() {
  assertBlockchainConfigured();

  if (!providerInstance) {
    providerInstance = new JsonRpcProvider(env.sepoliaRpcUrl, env.expectedChainId);
  }

  return providerInstance;
}

function getContract() {
  assertBlockchainConfigured();

  if (!contractInstance) {
    contractInstance = new Contract(env.contractAddress, contractAbi, getProvider());
  }

  return contractInstance;
}

async function assertExpectedNetwork(transaction) {
  const chainId = Number(transaction.chainId);

  if (chainId !== env.expectedChainId) {
    throw new AppError(
      409,
      `Expected Sepolia chain ${env.expectedChainId}, received ${chainId}.`,
      "WRONG_CHAIN"
    );
  }
}

function assertExpectedContract(transaction) {
  if (!transaction.to || transaction.to.toLowerCase() !== env.contractAddress.toLowerCase()) {
    throw new AppError(
      409,
      "Transaction was not sent to the configured SafeAssetRegistry contract.",
      "WRONG_CONTRACT_ADDRESS"
    );
  }
}

function assertSuccessfulReceipt(receipt) {
  if (receipt.status !== 1) {
    throw new AppError(409, "Transaction reverted on-chain.", "TRANSACTION_REVERTED");
  }
}

function findAssetRegistrationEvent(parsedLogs, { assetCode, metadataHash }) {
  return parsedLogs.find(
    (log) =>
      log.name === "AssetRegistered" &&
      log.args.assetCode === assetCode &&
      String(log.args.metadataHash).toLowerCase() === String(metadataHash).toLowerCase()
  );
}

function findInspectionRecordedEvent(
  parsedLogs,
  { inspectionCode, assetCode, recordHash, condition }
) {
  return parsedLogs.find(
    (log) =>
      log.name === "InspectionRecorded" &&
      log.args.inspectionCode === inspectionCode &&
      log.args.assetCode === assetCode &&
      String(log.args.recordHash).toLowerCase() === String(recordHash).toLowerCase() &&
      log.args.condition === condition
  );
}

function parseContractLogs(receipt) {
  const contract = getContract();

  return receipt.logs
    .filter((log) => log.address.toLowerCase() === env.contractAddress.toLowerCase())
    .map((log) => {
      try {
        return contract.interface.parseLog(log);
      } catch {
        return null;
      }
    })
    .filter(Boolean);
}

function isReadRevert(error) {
  return error?.code === "CALL_EXCEPTION" || error?.code === "BAD_DATA";
}

async function getTransactionArtifacts(transactionHash) {
  validateTransactionHash(transactionHash);

  const provider = getProvider();
  const [transaction, receipt] = await Promise.all([
    provider.getTransaction(transactionHash),
    provider.getTransactionReceipt(transactionHash)
  ]);

  if (!transaction || !receipt) {
    throw new AppError(404, "Transaction receipt not found on Sepolia.", "TRANSACTION_NOT_FOUND");
  }

  await assertExpectedNetwork(transaction);
  assertExpectedContract(transaction);

  assertSuccessfulReceipt(receipt);

  return {
    transaction,
    receipt,
    parsedLogs: parseContractLogs(receipt)
  };
}

async function verifyAssetRegistrationTransaction({ transactionHash, assetCode, metadataHash }) {
  const { transaction, receipt, parsedLogs } = await getTransactionArtifacts(transactionHash);
  const matchedEvent = findAssetRegistrationEvent(parsedLogs, { assetCode, metadataHash });

  if (!matchedEvent) {
    throw new AppError(
      409,
      "The transaction did not emit the expected asset-registration event.",
      "ASSET_EVENT_MISMATCH"
    );
  }

  return {
    transactionHash,
    blockNumber: receipt.blockNumber,
    chainId: Number(transaction.chainId),
    contractAddress: getAddress(env.contractAddress),
    walletAddress: getAddress(transaction.from),
    blockchainRecordedAt: new Date(Number(matchedEvent.args.timestamp) * 1000)
  };
}

async function verifyInspectionRecordingTransaction({
  transactionHash,
  inspectionCode,
  assetCode,
  recordHash,
  condition
}) {
  const { transaction, receipt, parsedLogs } = await getTransactionArtifacts(transactionHash);
  const matchedEvent = findInspectionRecordedEvent(parsedLogs, {
    inspectionCode,
    assetCode,
    recordHash,
    condition
  });

  if (!matchedEvent) {
    throw new AppError(
      409,
      "The transaction did not emit the expected inspection-proof event.",
      "INSPECTION_EVENT_MISMATCH"
    );
  }

  return {
    transactionHash,
    blockNumber: receipt.blockNumber,
    chainId: Number(transaction.chainId),
    contractAddress: getAddress(env.contractAddress),
    walletAddress: getAddress(transaction.from),
    blockchainRecordedAt: new Date(Number(matchedEvent.args.timestamp) * 1000)
  };
}

async function readAssetProof(assetCode) {
  assertBlockchainConfigured();

  try {
    const proof = await getContract().getAsset(assetCode);
    return {
      assetCode: proof.storedAssetCode,
      metadataHash: String(proof.metadataHash),
      registeredAt: new Date(Number(proof.registeredAt) * 1000),
      registeredBy: getAddress(proof.registeredBy),
      isActive: Boolean(proof.isActive),
      exists: Boolean(proof.exists)
    };
  } catch (error) {
    if (isReadRevert(error)) {
      return null;
    }

    throw error;
  }
}

async function readInspectionProof(inspectionCode) {
  assertBlockchainConfigured();

  try {
    const proof = await getContract().getInspection(inspectionCode);
    return {
      inspectionCode: proof.storedInspectionCode,
      assetCode: proof.storedAssetCode,
      recordHash: String(proof.recordHash),
      condition: proof.condition,
      recordedAt: new Date(Number(proof.recordedAt) * 1000),
      recordedBy: getAddress(proof.recordedBy),
      exists: Boolean(proof.exists)
    };
  } catch (error) {
    if (isReadRevert(error)) {
      return null;
    }

    throw error;
  }
}

async function verifyInspectionHash(inspectionCode, recordHash) {
  assertBlockchainConfigured();

  try {
    return await getContract().verifyInspection(inspectionCode, recordHash);
  } catch (error) {
    if (isReadRevert(error)) {
      return false;
    }

    throw error;
  }
}

async function isAuthorizedTechnicianOnChain(walletAddress) {
  assertBlockchainConfigured();

  return getContract().isAuthorizedTechnician(normalizeWalletAddress(walletAddress));
}

async function getContractOwner() {
  assertBlockchainConfigured();
  return getAddress(await getContract().owner());
}

module.exports = {
  contractAbi,
  normalizeWalletAddress,
  validateTransactionHash,
  verifyAssetRegistrationTransaction,
  verifyInspectionRecordingTransaction,
  readAssetProof,
  readInspectionProof,
  verifyInspectionHash,
  isAuthorizedTechnicianOnChain,
  getContractOwner,
  assertExpectedNetwork,
  assertExpectedContract,
  assertSuccessfulReceipt,
  findAssetRegistrationEvent,
  findInspectionRecordedEvent
};
