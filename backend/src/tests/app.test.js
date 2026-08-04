/* global jest */
const path = require("path");
const request = require("supertest");

process.env.NODE_ENV = "test";
process.env.DATABASE_URL = `file:${path.join(__dirname, "..", "..", "test.db").replace(/\\/g, "/")}`;
process.env.JWT_SECRET = "test-secret";
process.env.CORS_ORIGIN = "http://localhost:5173";
process.env.SEPOLIA_RPC_URL = "http://127.0.0.1:8545";
process.env.CONTRACT_ADDRESS = "0x755b738920e20d1140e1d3ea2f7dcb7b5c2f997c";
process.env.EXPECTED_CHAIN_ID = "11155111";

jest.mock("../services/blockchainService", () => ({
  normalizeWalletAddress: jest.fn((walletAddress) => walletAddress),
  getContractOwner: jest.fn().mockResolvedValue("0x95BFD6441B0dE882C6AEf16B0bdd08983717C4c7"),
  isAuthorizedTechnicianOnChain: jest.fn().mockResolvedValue(false),
  readInspectionProof: jest.fn().mockResolvedValue(null),
  readAssetProof: jest.fn().mockResolvedValue(null),
  verifyInspectionRecordingTransaction: jest.fn(),
  verifyAssetRegistrationTransaction: jest.fn()
}));

const { ensureTestDatabase } = require("./helpers/testApp");
ensureTestDatabase();

const { prisma } = require("../lib/prisma");
const app = require("../app");

async function loginAs(email, password) {
  const response = await request(app).post("/api/auth/login").send({ email, password });
  return response.body.data.token;
}

afterAll(async () => {
  await prisma.$disconnect();
});

test("GET /api/health returns service status", async () => {
  const response = await request(app).get("/api/health");

  expect(response.statusCode).toBe(200);
  expect(response.body.success).toBe(true);
  expect(response.body.data.status).toBe("ok");
});

test("GET /api/health allows localhost frontend fallback ports during development", async () => {
  const response = await request(app).get("/api/health").set("Origin", "http://localhost:5174");

  expect(response.statusCode).toBe(200);
  expect(response.headers["access-control-allow-origin"]).toBe("http://localhost:5174");
});

test("POST /api/auth/login succeeds for the seeded admin", async () => {
  const response = await request(app).post("/api/auth/login").send({
    email: "admin@safeasset.local",
    password: "AdminPass123!"
  });

  expect(response.statusCode).toBe(200);
  expect(response.body.data.token).toBeTruthy();
  expect(response.body.data.user.email).toBe("admin@safeasset.local");
  expect(response.body.data.user.passwordHash).toBeUndefined();
});

test("POST /api/auth/login rejects invalid credentials", async () => {
  const response = await request(app).post("/api/auth/login").send({
    email: "admin@safeasset.local",
    password: "WrongPass123!"
  });

  expect(response.statusCode).toBe(401);
  expect(response.body.success).toBe(false);
});

test("GET /api/assets rejects missing tokens", async () => {
  const response = await request(app).get("/api/assets");

  expect(response.statusCode).toBe(401);
  expect(response.body.error.code).toBe("UNAUTHORIZED");
});

test("POST /api/assets creates an asset for admins", async () => {
  const token = await loginAs("admin@safeasset.local", "AdminPass123!");
  const response = await request(app)
    .post("/api/assets")
    .set("Authorization", `Bearer ${token}`)
    .send({
      assetCode: "LAB-100",
      name: "Laboratory Refrigerator",
      category: "Laboratory",
      serialNumber: "LAB-SN-100",
      manufacturer: "ColdSafe",
      department: "Research",
      location: "Bio Lab",
      installationDate: "2026-01-01T00:00:00.000Z",
      status: "SAFE",
      description: "Stores temperature-sensitive samples."
    });

  expect(response.statusCode).toBe(201);
  expect(response.body.data.assetCode).toBe("LAB-100");
});

test("POST /api/assets rejects duplicate asset codes", async () => {
  const token = await loginAs("admin@safeasset.local", "AdminPass123!");
  const response = await request(app)
    .post("/api/assets")
    .set("Authorization", `Bearer ${token}`)
    .send({
      assetCode: "FE-001",
      name: "Duplicate Fire Extinguisher",
      category: "Safety",
      status: "SAFE"
    });

  expect(response.statusCode).toBe(409);
  expect(response.body.error.code).toBe("DUPLICATE_ASSET");
});

test("POST /api/inspections creates an inspection", async () => {
  const token = await loginAs("technician@safeasset.local", "TechPass123!");
  const asset = await prisma.asset.findUnique({ where: { assetCode: "LAB-100" } });
  const response = await request(app)
    .post("/api/inspections")
    .set("Authorization", `Bearer ${token}`)
    .send({
      assetId: asset.id,
      inspectionDate: "2026-07-15T09:00:00.000Z",
      condition: "SAFE",
      actionTaken: "Cleaned condenser.",
      recommendations: "Recheck quarterly.",
      notes: "Operating within threshold.",
      nextInspectionDate: "2026-10-15T09:00:00.000Z"
    });

  expect(response.statusCode).toBe(201);
  expect(response.body.data.inspectionCode).toMatch(/^INSP-/);
  expect(response.body.data.condition).toBe("SAFE");
  expect(response.body.data.blockchain.status).toBe("PENDING");
});

test("POST /api/inspections rejects unreasonably future dates", async () => {
  const token = await loginAs("technician@safeasset.local", "TechPass123!");
  const asset = await prisma.asset.findUnique({ where: { assetCode: "LAB-100" } });
  const response = await request(app)
    .post("/api/inspections")
    .set("Authorization", `Bearer ${token}`)
    .send({
      assetId: asset.id,
      inspectionDate: "2026-09-30T09:00:00.000Z",
      condition: "SAFE",
      nextInspectionDate: "2026-10-30T09:00:00.000Z"
    });

  expect(response.statusCode).toBe(400);
  expect(response.body.error.code).toBe("VALIDATION_ERROR");
});

test("TECHNICIAN cannot access admin-only user creation", async () => {
  const token = await loginAs("technician@safeasset.local", "TechPass123!");
  const response = await request(app)
    .post("/api/users")
    .set("Authorization", `Bearer ${token}`)
    .send({
      fullName: "Unauthorized User",
      email: "unauthorized@safeasset.local",
      password: "UserPass123!",
      role: "TECHNICIAN",
      active: true
    });

  expect(response.statusCode).toBe(403);
  expect(response.body.error.code).toBe("FORBIDDEN");
});

test("TECHNICIAN cannot create assets", async () => {
  const token = await loginAs("technician@safeasset.local", "TechPass123!");
  const response = await request(app)
    .post("/api/assets")
    .set("Authorization", `Bearer ${token}`)
    .send({
      assetCode: "TECH-001",
      name: "Technician Attempted Asset",
      category: "Safety",
      status: "SAFE"
    });

  expect(response.statusCode).toBe(403);
  expect(response.body.error.code).toBe("FORBIDDEN");
});

test("TECHNICIAN can view recent dashboard activity", async () => {
  const token = await loginAs("technician@safeasset.local", "TechPass123!");
  const response = await request(app)
    .get("/api/dashboard/recent-activity")
    .set("Authorization", `Bearer ${token}`);

  expect(response.statusCode).toBe(200);
  expect(response.body.data).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        action: expect.any(String),
        description: expect.any(String)
      })
    ])
  );
});

test("GET /api/public/assets/:assetCode returns the public asset passport", async () => {
  const response = await request(app).get("/api/public/assets/fe-001");

  expect(response.statusCode).toBe(200);
  expect(response.body.data.assetCode).toBe("FE-001");
  expect(response.body.data.latestInspection).toBeTruthy();
  expect(response.body.data.integrity).toEqual(
    expect.objectContaining({
      asset: expect.objectContaining({ status: "NOT_ANCHORED" }),
      latestInspection: expect.objectContaining({ status: "NOT_ANCHORED" })
    })
  );
  expect(response.body.data.recentInspections).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        inspectionCode: "INSP-FE-001",
        condition: "SAFE"
      })
    ])
  );
  expect(response.body.data.notes).toBeUndefined();
});

test("GET /api/public/inspections/:inspectionCode/verification returns a safe public result", async () => {
  const response = await request(app).get(
    "/api/public/inspections/INSP-FE-001/verification"
  );

  expect(response.statusCode).toBe(200);
  expect(response.body.data).toEqual(
    expect.objectContaining({
      inspectionCode: "INSP-FE-001",
      assetCode: "FE-001",
      localHash: expect.stringMatching(/^0x[a-f0-9]{64}$/),
      blockchainHash: null,
      match: null,
      status: "NOT_ANCHORED"
    })
  );
  expect(response.body.data.notes).toBeUndefined();
  expect(response.body.data.actionTaken).toBeUndefined();
});

test("GET /api/assets/:id returns 404 for unknown assets", async () => {
  const token = await loginAs("admin@safeasset.local", "AdminPass123!");
  const response = await request(app)
    .get("/api/assets/999999")
    .set("Authorization", `Bearer ${token}`);

  expect(response.statusCode).toBe(404);
  expect(response.body.error.code).toBe("ASSET_NOT_FOUND");
});

test("GET /api/inspections supports text search for frontend filtering", async () => {
  const token = await loginAs("admin@safeasset.local", "AdminPass123!");
  const response = await request(app)
    .get("/api/inspections")
    .query({ search: "LAB-100" })
    .set("Authorization", `Bearer ${token}`);

  expect(response.statusCode).toBe(200);
  expect(response.body.data.items).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        asset: expect.objectContaining({
          assetCode: "LAB-100"
        })
      })
    ])
  );
});
