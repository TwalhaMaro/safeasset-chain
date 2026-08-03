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
  verifyInspectionRecordingTransaction: jest.fn(),
  readInspectionProof: jest.fn(),
  verifyInspectionHash: jest.fn()
}));

const { ensureTestDatabase } = require("./helpers/testApp");
ensureTestDatabase();

const { prisma } = require("../lib/prisma");
const { AppError } = require("../utils/appError");
const { prepareInspectionProof } = require("../utils/proofHashing");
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

  const result = await confirmInspectionBlockchainProof(inspection.id, "0x1111111111111111111111111111111111111111111111111111111111111111", { id: 1 });

  expect(result.blockchain.status).toBe("CONFIRMED");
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

test("getInspectionVerification reports tampering when the current record no longer matches the stored hash", async () => {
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
      blockchainStatus: "CONFIRMED",
      notes: "Tampered local value"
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
  blockchainService.verifyInspectionHash.mockResolvedValueOnce(false);

  const verification = await getInspectionVerification(inspection.id);

  expect(verification.verificationStatus).toBe("TAMPERED");
  expect(verification.localHashMatchesStored).toBe(false);
});
