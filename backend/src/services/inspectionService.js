const { prisma } = require("../lib/prisma");
const { AppError } = require("../utils/appError");
const { parsePagination, buildPagination } = require("../utils/pagination");
const { determineStatusFromInspection } = require("../utils/assetStatus");
const { generateUniqueInspectionCode } = require("../utils/codeGenerators");
const { serializeInspection } = require("../utils/serializers");
const { prepareInspectionProof } = require("../utils/proofHashing");
const { env } = require("../config/env");

async function listInspections(filters) {
  const { page, pageSize, skip } = parsePagination(filters);
  const where = {};

  if (filters.search) {
    where.OR = [
      { inspectionCode: { contains: filters.search } },
      { asset: { assetCode: { contains: filters.search } } },
      { asset: { name: { contains: filters.search } } },
      { technician: { fullName: { contains: filters.search } } },
      { technician: { email: { contains: filters.search } } }
    ];
  }

  if (filters.assetId) {
    where.assetId = filters.assetId;
  }

  if (filters.technicianId) {
    where.technicianId = filters.technicianId;
  }

  if (filters.condition) {
    where.condition = filters.condition;
  }

  if (filters.fromDate || filters.toDate) {
    where.inspectionDate = {};
    if (filters.fromDate) {
      where.inspectionDate.gte = filters.fromDate;
    }
    if (filters.toDate) {
      where.inspectionDate.lte = filters.toDate;
    }
  }

  const [items, totalItems] = await Promise.all([
    prisma.inspection.findMany({
      where,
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
      },
      orderBy: { inspectionDate: "desc" },
      skip,
      take: pageSize
    }),
    prisma.inspection.count({ where })
  ]);

  return {
    items: items.map(serializeInspection),
    pagination: buildPagination(page, pageSize, totalItems)
  };
}

async function getInspectionById(id) {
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

  return serializeInspection(inspection);
}

async function createInspection(payload, user) {
  const asset = await prisma.asset.findUnique({
    where: { id: payload.assetId }
  });

  if (!asset) {
    throw new AppError(404, "Asset not found.", "ASSET_NOT_FOUND");
  }

  if (asset.status === "DECOMMISSIONED") {
    throw new AppError(
      409,
      "Decommissioned assets cannot receive new inspections.",
      "ASSET_DECOMMISSIONED"
    );
  }

  const inspectionCode = await generateUniqueInspectionCode(prisma);
  const nextStatus = determineStatusFromInspection(
    asset.status,
    payload.condition,
    payload.nextInspectionDate
  );

  const createdInspection = await prisma.$transaction(async (tx) => {
    const draftInspection = {
      inspectionCode,
      assetId: payload.assetId,
      technicianId: user.id,
      assetCodeSnapshot: asset.assetCode,
      inspectionDate: payload.inspectionDate,
      condition: payload.condition,
      actionTaken: payload.actionTaken || null,
      recommendations: payload.recommendations || null,
      notes: payload.notes || null,
      nextInspectionDate: payload.nextInspectionDate || null
    };
    const proof = prepareInspectionProof(draftInspection, asset.assetCode);
    const inspection = await tx.inspection.create({
      data: {
        ...draftInspection,
        canonicalVersion: proof.canonicalVersion,
        recordHash: proof.recordHash,
        blockchainStatus: env.blockchainEnabled ? "PENDING" : "NOT_ANCHORED",
        verificationStatus: "NOT_CHECKED"
      }
    });

    await tx.asset.update({
      where: { id: asset.id },
      data: { status: nextStatus }
    });

    await tx.activityLog.create({
      data: {
        userId: user.id,
        action: "CREATE_INSPECTION",
        entityType: "Inspection",
        entityId: String(inspection.id),
        description: `Recorded inspection ${inspectionCode} for asset ${asset.assetCode}.`
      }
    });

    return inspection;
  });

  return getInspectionById(createdInspection.id);
}

module.exports = {
  listInspections,
  getInspectionById,
  createInspection
};
