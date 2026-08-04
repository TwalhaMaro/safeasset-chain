/* global jest */
const path = require("path");

process.env.NODE_ENV = "test";
process.env.DATABASE_URL = `file:${path.join(__dirname, "..", "..", "test.db").replace(/\\/g, "/")}`;
process.env.JWT_SECRET = "test-secret";
process.env.CORS_ORIGIN = "http://localhost:5173";
process.env.SEPOLIA_RPC_URL = "http://127.0.0.1:8545";
process.env.CONTRACT_ADDRESS = "0x755b738920e20d1140e1d3ea2f7dcb7b5c2f997c";
process.env.EXPECTED_CHAIN_ID = "11155111";

jest.mock("../services/blockchainService", () => ({
  verifyAssetRegistrationTransaction: jest.fn(),
  verifyInspectionRecordingTransaction: jest.fn(),
  readAssetProof: jest.fn(),
  readInspectionProof: jest.fn()
}));

const { ensureTestDatabase } = require("./helpers/testApp");
ensureTestDatabase();

const { prisma } = require("../lib/prisma");
const { AppError } = require("../utils/appError");
const { prepareAssetProof, prepareInspectionProof } = require("../utils/proofHashing");
const {
  confirmAssetBlockchainProof,
  getAssetBlockchainStatus
} = require("../services/assetBlockchainService");
const {
  confirmInspectionBlockchainProof,
  getInspectionVerification
} = require("../services/inspectionBlockchainService");
const blockchainService = require("../services/blockchainService");

afterAll(async () => {
  await prisma.$disconnect();
});

test("confirmInspectionBlockchainProof stores confirmed transaction details", async () => {
  const inspection = await prisma.inspection.findUnique({
    where: { inspectionCode: "INSP-FE-001" }
  });
  const admin = await prisma.user.findUnique({
    where: { email: "admin@safeasset.local" }
  });

  blockchainService.verifyInspectionRecordingTransaction.mockResolvedValueOnce({
    transactionHash: "0x1111111111111111111111111111111111111111111111111111111111111111",
    blockNumber: 12345,
    chainId: 11155111,
    contractAddress: "0x755b738920e20d1140e1d3ea2f7dcb7b5c2f997c",
    walletAddress: "0x95BFD6441B0dE882C6AEf16B0bdd08983717C4c7",
    blockchainRecordedAt: new Date("2026-08-01T12:00:00.000Z"),
    verificationStatus: "VERIFIED",
    verificationCheckedAt: new Date("2026-08-01T12:01:00.000Z")
  });

  const result = await confirmInspectionBlockchainProof(
    inspection.id,
    "0x1111111111111111111111111111111111111111111111111111111111111111",
    { id: admin.id }
  );

  expect(result.blockchain.status).toBe("CONFIRMED");
  expect(result.blockchain.verificationStatus).toBe("NOT_CHECKED");
  expect(result.blockchain.transactionHash).toBe(
    "0x1111111111111111111111111111111111111111111111111111111111111111"
  );
});

test("confirmInspectionBlockchainProof marks the inspection failed when verification rejects the receipt", async () => {
  const inspection = await prisma.inspection.findUnique({
    where: { inspectionCode: "INSP-GEN-002" }
  });

  blockchainService.verifyInspectionRecordingTransaction.mockRejectedValueOnce(
    new AppError(
      409,
      "The transaction was sent to the wrong contract address.",
      "WRONG_CONTRACT_ADDRESS"
    )
  );

  await expect(
    confirmInspectionBlockchainProof(
      inspection.id,
      "0x2222222222222222222222222222222222222222222222222222222222222222",
      { id: 1 }
    )
  ).rejects.toThrow("The transaction was sent to the wrong contract address.");

  const failedInspection = await prisma.inspection.findUnique({
    where: { id: inspection.id }
  });

  expect(failedInspection.blockchainStatus).toBe("FAILED");
  expect(failedInspection.blockchainError).toBe(
    "The transaction was sent to the wrong contract address."
  );
});

test("getInspectionVerification returns VERIFIED when the current database hash matches the on-chain proof", async () => {
  const inspection = await prisma.inspection.findUnique({
    where: { inspectionCode: "INSP-FE-001" },
    include: { asset: true }
  });
  const originalProof = prepareInspectionProof(
    {
      inspectionCode: inspection.inspectionCode,
      technicianId: inspection.technicianId,
      inspectionDate: inspection.inspectionDate,
      condition: inspection.condition,
      actionTaken: inspection.actionTaken,
      recommendations: inspection.recommendations,
      notes: inspection.notes,
      nextInspectionDate: inspection.nextInspectionDate
    },
    inspection.asset.assetCode
  );

  await prisma.inspection.update({
    where: { id: inspection.id },
    data: {
      assetCodeSnapshot: inspection.asset.assetCode,
      canonicalVersion: originalProof.canonicalVersion,
      recordHash: originalProof.recordHash,
      blockchainStatus: "CONFIRMED",
      verificationStatus: "NOT_CHECKED"
    }
  });

  blockchainService.readInspectionProof.mockResolvedValueOnce({
    inspectionCode: inspection.inspectionCode,
    assetCode: inspection.asset.assetCode,
    recordHash: originalProof.recordHash,
    condition: inspection.condition,
    recordedAt: new Date("2026-08-01T12:00:00.000Z"),
    recordedBy: "0x95BFD6441B0dE882C6AEf16B0bdd08983717C4c7",
    exists: true
  });

  const verification = await getInspectionVerification(inspection.id);

  expect(verification.status).toBe("VERIFIED");
  expect(verification.match).toBe(true);
  expect(verification.currentHash).toBe(originalProof.recordHash);
  expect(verification.onChainHash).toBe(originalProof.recordHash);
});

test("getInspectionVerification reports tampering when the current database hash differs from the on-chain proof", async () => {
  const inspection = await prisma.inspection.findUnique({
    where: { inspectionCode: "INSP-MED-004" },
    include: { asset: true }
  });
  const originalProof = prepareInspectionProof(
    {
      inspectionCode: inspection.inspectionCode,
      technicianId: inspection.technicianId,
      inspectionDate: inspection.inspectionDate,
      condition: inspection.condition,
      actionTaken: inspection.actionTaken,
      recommendations: inspection.recommendations,
      notes: inspection.notes,
      nextInspectionDate: inspection.nextInspectionDate
    },
    inspection.asset.assetCode
  );

  await prisma.inspection.update({
    where: { id: inspection.id },
    data: {
      assetCodeSnapshot: inspection.asset.assetCode,
      canonicalVersion: originalProof.canonicalVersion,
      recordHash: originalProof.recordHash,
      blockchainStatus: "CONFIRMED"
    }
  });
  await prisma.$executeRawUnsafe(
    'UPDATE "Inspection" SET "notes" = ? WHERE "id" = ?',
    "Tampered local value",
    inspection.id
  );

  blockchainService.readInspectionProof.mockResolvedValueOnce({
    inspectionCode: inspection.inspectionCode,
    assetCode: inspection.asset.assetCode,
    recordHash: originalProof.recordHash,
    condition: inspection.condition,
    recordedAt: new Date("2026-08-01T12:00:00.000Z"),
    recordedBy: "0x95BFD6441B0dE882C6AEf16B0bdd08983717C4c7",
    exists: true
  });

  const verification = await getInspectionVerification(inspection.id);

  expect(verification.status).toBe("TAMPERED");
  expect(verification.match).toBe(false);
  expect(verification.onChainHash).toBe(originalProof.recordHash);
});

test("CONFIRMED never automatically implies VERIFIED", async () => {
  const inspection = await prisma.inspection.findUnique({
    where: { inspectionCode: "INSP-GEN-002" },
    include: { asset: true }
  });
  const originalProof = prepareInspectionProof(
    {
      inspectionCode: inspection.inspectionCode,
      technicianId: inspection.technicianId,
      inspectionDate: inspection.inspectionDate,
      condition: inspection.condition,
      actionTaken: inspection.actionTaken,
      recommendations: inspection.recommendations,
      notes: inspection.notes,
      nextInspectionDate: inspection.nextInspectionDate
    },
    inspection.asset.assetCode
  );

  await prisma.inspection.update({
    where: { id: inspection.id },
    data: {
      assetCodeSnapshot: inspection.asset.assetCode,
      canonicalVersion: originalProof.canonicalVersion,
      recordHash: originalProof.recordHash,
      blockchainStatus: "CONFIRMED",
      verificationStatus: "VERIFIED",
      notes: "Modified after confirmation"
    }
  });

  blockchainService.readInspectionProof.mockResolvedValueOnce({
    inspectionCode: inspection.inspectionCode,
    assetCode: inspection.asset.assetCode,
    recordHash: originalProof.recordHash,
    condition: inspection.condition,
    recordedAt: new Date("2026-08-01T12:00:00.000Z"),
    recordedBy: "0x95BFD6441B0dE882C6AEf16B0bdd08983717C4c7",
    exists: true
  });

  const verification = await getInspectionVerification(inspection.id);

  expect(verification.blockchainStatus).toBe("CONFIRMED");
  expect(verification.status).toBe("TAMPERED");
});

test("getInspectionVerification returns UNAVAILABLE when Sepolia cannot be reached and does not persist TAMPERED", async () => {
  const inspection = await prisma.inspection.findUnique({
    where: { inspectionCode: "INSP-ELEV-003" },
    include: { asset: true }
  });
  const originalProof = prepareInspectionProof(
    {
      inspectionCode: inspection.inspectionCode,
      technicianId: inspection.technicianId,
      inspectionDate: inspection.inspectionDate,
      condition: inspection.condition,
      actionTaken: inspection.actionTaken,
      recommendations: inspection.recommendations,
      notes: inspection.notes,
      nextInspectionDate: inspection.nextInspectionDate
    },
    inspection.asset.assetCode
  );

  await prisma.inspection.update({
    where: { id: inspection.id },
    data: {
      assetCodeSnapshot: inspection.asset.assetCode,
      canonicalVersion: originalProof.canonicalVersion,
      recordHash: originalProof.recordHash,
      blockchainStatus: "CONFIRMED",
      verificationStatus: "VERIFIED",
      notes: "Locally changed while RPC unavailable"
    }
  });

  blockchainService.readInspectionProof.mockRejectedValueOnce(new Error("RPC offline"));

  const verification = await getInspectionVerification(inspection.id);
  const persistedInspection = await prisma.inspection.findUnique({
    where: { id: inspection.id }
  });

  expect(verification.status).toBe("UNAVAILABLE");
  expect(persistedInspection.verificationStatus).toBe("VERIFIED");
});

test("getInspectionVerification returns NOT_ANCHORED when no valid on-chain proof exists", async () => {
  const inspection = await prisma.inspection.findUnique({
    where: { inspectionCode: "INSP-FE-001" },
    include: { asset: true }
  });
  const originalProof = prepareInspectionProof(
    {
      inspectionCode: inspection.inspectionCode,
      technicianId: inspection.technicianId,
      inspectionDate: inspection.inspectionDate,
      condition: inspection.condition,
      actionTaken: inspection.actionTaken,
      recommendations: inspection.recommendations,
      notes: inspection.notes,
      nextInspectionDate: inspection.nextInspectionDate
    },
    inspection.asset.assetCode
  );

  await prisma.inspection.update({
    where: { id: inspection.id },
    data: {
      assetCodeSnapshot: inspection.asset.assetCode,
      canonicalVersion: originalProof.canonicalVersion,
      recordHash: originalProof.recordHash,
      blockchainStatus: "PENDING",
      verificationStatus: "NOT_CHECKED"
    }
  });

  blockchainService.readInspectionProof.mockResolvedValueOnce(null);

  const verification = await getInspectionVerification(inspection.id);

  expect(verification.status).toBe("NOT_ANCHORED");
  expect(verification.onChainHash).toBeNull();
});

test("verification uses the on-chain contract hash rather than only the locally stored original hash", async () => {
  const inspection = await prisma.inspection.findUnique({
    where: { inspectionCode: "INSP-GEN-002" },
    include: { asset: true }
  });
  const originalProof = prepareInspectionProof(
    {
      inspectionCode: inspection.inspectionCode,
      technicianId: inspection.technicianId,
      inspectionDate: inspection.inspectionDate,
      condition: inspection.condition,
      actionTaken: inspection.actionTaken,
      recommendations: inspection.recommendations,
      notes: inspection.notes,
      nextInspectionDate: inspection.nextInspectionDate
    },
    inspection.asset.assetCode
  );

  await prisma.inspection.update({
    where: { id: inspection.id },
    data: {
      assetCodeSnapshot: inspection.asset.assetCode,
      canonicalVersion: originalProof.canonicalVersion,
      recordHash: originalProof.recordHash,
      blockchainStatus: "CONFIRMED",
      verificationStatus: "NOT_CHECKED"
    }
  });

  blockchainService.readInspectionProof.mockResolvedValueOnce({
    inspectionCode: inspection.inspectionCode,
    assetCode: inspection.asset.assetCode,
    recordHash: "0xffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff",
    condition: inspection.condition,
    recordedAt: new Date("2026-08-01T12:00:00.000Z"),
    recordedBy: "0x95BFD6441B0dE882C6AEf16B0bdd08983717C4c7",
    exists: true
  });

  const verification = await getInspectionVerification(inspection.id);

  expect(verification.currentHash).toBe(originalProof.recordHash);
  expect(verification.status).toBe("TAMPERED");
});

test("confirmAssetBlockchainProof records confirmation without implying verification", async () => {
  const asset = await prisma.asset.findUnique({ where: { assetCode: "FE-001" } });
  const admin = await prisma.user.findUnique({ where: { email: "admin@safeasset.local" } });

  await prisma.asset.update({
    where: { id: asset.id },
    data: {
      canonicalVersion: null,
      metadataHash: null,
      blockchainStatus: "NOT_ANCHORED",
      transactionHash: null,
      verificationStatus: "VERIFIED",
      verificationCheckedAt: new Date("2026-08-01T12:00:00.000Z")
    }
  });

  blockchainService.verifyAssetRegistrationTransaction.mockResolvedValueOnce({
    transactionHash: "0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
    blockNumber: 54321,
    chainId: 11155111,
    contractAddress: "0x755b738920e20d1140e1d3ea2f7dcb7b5c2f997c",
    walletAddress: "0x95BFD6441B0dE882C6AEf16B0bdd08983717C4c7",
    blockchainRecordedAt: new Date("2026-08-04T01:15:00.000Z"),
    verificationStatus: "VERIFIED"
  });

  const result = await confirmAssetBlockchainProof(
    asset.id,
    "0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
    { id: admin.id }
  );

  expect(result.blockchain.status).toBe("CONFIRMED");
  expect(result.blockchain.verificationStatus).toBe("NOT_CHECKED");
  expect(result.blockchain.verificationCheckedAt).toBeNull();
});

test("getAssetBlockchainStatus verifies the current database metadata against Sepolia", async () => {
  const asset = await prisma.asset.findUnique({ where: { assetCode: "GEN-002" } });
  const originalProof = prepareAssetProof(asset);

  await prisma.asset.update({
    where: { id: asset.id },
    data: {
      canonicalVersion: originalProof.canonicalVersion,
      metadataHash: originalProof.metadataHash,
      blockchainStatus: "CONFIRMED",
      verificationStatus: "NOT_CHECKED"
    }
  });

  blockchainService.readAssetProof.mockResolvedValueOnce({
    assetCode: asset.assetCode,
    metadataHash: originalProof.metadataHash,
    registeredAt: new Date("2026-08-04T01:15:00.000Z"),
    registeredBy: "0x95BFD6441B0dE882C6AEf16B0bdd08983717C4c7",
    isActive: true,
    exists: true
  });

  const verification = await getAssetBlockchainStatus(asset.id);

  expect(verification.local.verificationStatus).toBe("VERIFIED");
  expect(verification.local.currentMetadataHash).toBe(originalProof.metadataHash);
  expect(verification.onChain.metadataHash).toBe(originalProof.metadataHash);
});

test("getAssetBlockchainStatus reports tampering after asset metadata changes", async () => {
  const asset = await prisma.asset.findUnique({ where: { assetCode: "ELEV-003" } });
  const originalProof = prepareAssetProof(asset);

  await prisma.asset.update({
    where: { id: asset.id },
    data: {
      canonicalVersion: originalProof.canonicalVersion,
      metadataHash: originalProof.metadataHash,
      blockchainStatus: "CONFIRMED",
      verificationStatus: "VERIFIED",
      location: "Unauthorized location change"
    }
  });

  blockchainService.readAssetProof.mockResolvedValueOnce({
    assetCode: asset.assetCode,
    metadataHash: originalProof.metadataHash,
    registeredAt: new Date("2026-08-04T01:15:00.000Z"),
    registeredBy: "0x95BFD6441B0dE882C6AEf16B0bdd08983717C4c7",
    isActive: true,
    exists: true
  });

  const verification = await getAssetBlockchainStatus(asset.id);

  expect(verification.local.verificationStatus).toBe("TAMPERED");
  expect(verification.local.currentMetadataHash).not.toBe(originalProof.metadataHash);
  expect(verification.onChain.metadataHash).toBe(originalProof.metadataHash);
});

test("asset RPC failure returns UNAVAILABLE without replacing a prior integrity result", async () => {
  const asset = await prisma.asset.findUnique({ where: { assetCode: "MED-004" } });

  await prisma.asset.update({
    where: { id: asset.id },
    data: { verificationStatus: "VERIFIED" }
  });
  blockchainService.readAssetProof.mockRejectedValueOnce(new Error("RPC offline"));

  const verification = await getAssetBlockchainStatus(asset.id);
  const persistedAsset = await prisma.asset.findUnique({ where: { id: asset.id } });

  expect(verification.local.verificationStatus).toBe("UNAVAILABLE");
  expect(persistedAsset.verificationStatus).toBe("VERIFIED");
});

test("verification fails closed when an inspection uses an unsupported canonical version", async () => {
  const inspection = await prisma.inspection.findUnique({
    where: { inspectionCode: "INSP-FE-001" }
  });

  await prisma.inspection.update({
    where: { id: inspection.id },
    data: {
      canonicalVersion: "inspection-record-v0",
      verificationStatus: "VERIFIED"
    }
  });

  const verification = await getInspectionVerification(inspection.id);
  const persisted = await prisma.inspection.findUnique({ where: { id: inspection.id } });

  expect(verification.status).toBe("UNAVAILABLE");
  expect(verification.currentHash).toBeNull();
  expect(persisted.verificationStatus).toBe("VERIFIED");
});
