const { prisma } = require("../lib/prisma");
const { AppError } = require("../utils/appError");
const { serializeAsset, serializeInspection } = require("../utils/serializers");
const { parsePagination, buildPagination } = require("../utils/pagination");
const { logActivity } = require("./activityLogService");

function buildBaseAssetWhere(filters) {
  const where = {};

  if (filters.category) {
    where.category = { equals: filters.category };
  }

  if (filters.department) {
    where.department = { equals: filters.department };
  }

  if (filters.location) {
    where.location = { equals: filters.location };
  }

  if (filters.search) {
    where.OR = [
      { assetCode: { contains: filters.search } },
      { name: { contains: filters.search } },
      { category: { contains: filters.search } },
      { serialNumber: { contains: filters.search } },
      { manufacturer: { contains: filters.search } },
      { department: { contains: filters.search } },
      { location: { contains: filters.search } }
    ];
  }

  return where;
}

async function listAssets(filters) {
  const { page, pageSize } = parsePagination(filters);
  const where = buildBaseAssetWhere(filters);

  const assets = await prisma.asset.findMany({
    where,
    include: {
      createdBy: true,
      inspections: {
        orderBy: { inspectionDate: "desc" },
        take: 1
      }
    },
    orderBy: { createdAt: "desc" }
  });

  const serialized = assets.map(serializeAsset).filter((asset) => {
    if (!filters.status) {
      return true;
    }

    return asset.status === filters.status;
  });

  const startIndex = (page - 1) * pageSize;

  return {
    items: serialized.slice(startIndex, startIndex + pageSize),
    pagination: buildPagination(page, pageSize, serialized.length)
  };
}

async function getAssetById(id) {
  const asset = await prisma.asset.findUnique({
    where: { id },
    include: {
      createdBy: true,
      inspections: {
        include: {
          technician: true
        },
        orderBy: { inspectionDate: "desc" }
      }
    }
  });

  if (!asset) {
    throw new AppError(404, "Asset not found.", "ASSET_NOT_FOUND");
  }

  return serializeAsset(asset);
}

async function createAsset(payload, user) {
  try {
    const asset = await prisma.asset.create({
      data: {
        ...payload,
        serialNumber: payload.serialNumber || null,
        manufacturer: payload.manufacturer || null,
        department: payload.department || null,
        location: payload.location || null,
        installationDate: payload.installationDate || null,
        description: payload.description || null,
        createdById: user.id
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
      userId: user.id,
      action: "CREATE_ASSET",
      entityType: "Asset",
      entityId: asset.id,
      description: `Created asset ${asset.assetCode}.`
    });

    return serializeAsset(asset);
  } catch (error) {
    if (error.code === "P2002") {
      throw new AppError(409, "Asset code or serial number already exists.", "DUPLICATE_ASSET");
    }

    throw error;
  }
}

async function updateAsset(id, payload, user) {
  await getAssetById(id);

  try {
    const asset = await prisma.asset.update({
      where: { id },
      data: {
        ...payload,
        serialNumber: payload.serialNumber || null,
        manufacturer: payload.manufacturer || null,
        department: payload.department || null,
        location: payload.location || null,
        installationDate: payload.installationDate || null,
        description: payload.description || null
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
      userId: user.id,
      action: "UPDATE_ASSET",
      entityType: "Asset",
      entityId: asset.id,
      description: `Updated asset ${asset.assetCode}.`
    });

    return serializeAsset(asset);
  } catch (error) {
    if (error.code === "P2002") {
      throw new AppError(409, "Asset code or serial number already exists.", "DUPLICATE_ASSET");
    }

    throw error;
  }
}

async function updateAssetStatus(id, status, user) {
  const existing = await prisma.asset.findUnique({ where: { id } });

  if (!existing) {
    throw new AppError(404, "Asset not found.", "ASSET_NOT_FOUND");
  }

  const asset = await prisma.asset.update({
    where: { id },
    data: { status },
    include: {
      createdBy: true,
      inspections: {
        orderBy: { inspectionDate: "desc" },
        take: 1
      }
    }
  });

  await logActivity({
    userId: user.id,
    action: "UPDATE_ASSET_STATUS",
    entityType: "Asset",
    entityId: asset.id,
    description: `Changed asset ${asset.assetCode} status to ${status}.`
  });

  return serializeAsset(asset);
}

async function deleteAsset(id, user) {
  const asset = await prisma.asset.findUnique({
    where: { id },
    include: {
      inspections: {
        select: { id: true }
      }
    }
  });

  if (!asset) {
    throw new AppError(404, "Asset not found.", "ASSET_NOT_FOUND");
  }

  if (asset.inspections.length > 0) {
    throw new AppError(
      409,
      "Assets with inspection history must be decommissioned instead of deleted.",
      "ASSET_DELETE_BLOCKED"
    );
  }

  await prisma.asset.delete({ where: { id } });

  await logActivity({
    userId: user.id,
    action: "DELETE_ASSET",
    entityType: "Asset",
    entityId: asset.id,
    description: `Deleted asset ${asset.assetCode}.`
  });

  return {
    id: asset.id,
    deleted: true
  };
}

async function getAssetInspectionHistory(assetId, filters) {
  const asset = await prisma.asset.findUnique({
    where: { id: assetId }
  });

  if (!asset) {
    throw new AppError(404, "Asset not found.", "ASSET_NOT_FOUND");
  }

  const { page, pageSize, skip } = parsePagination(filters);

  const [items, totalItems] = await Promise.all([
    prisma.inspection.findMany({
      where: { assetId },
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
    prisma.inspection.count({ where: { assetId } })
  ]);

  return {
    items: items.map(serializeInspection),
    pagination: buildPagination(page, pageSize, totalItems)
  };
}

module.exports = {
  listAssets,
  getAssetById,
  createAsset,
  updateAsset,
  updateAssetStatus,
  deleteAsset,
  getAssetInspectionHistory
};

