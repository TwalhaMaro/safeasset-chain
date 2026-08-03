const bcrypt = require("bcryptjs");
const { prisma } = require("../lib/prisma");
const { AppError } = require("../utils/appError");
const { parsePagination, buildPagination } = require("../utils/pagination");
const { serializeUser } = require("../utils/serializers");
const { logActivity } = require("./activityLogService");
const {
  getContractOwner,
  isAuthorizedTechnicianOnChain,
  normalizeWalletAddress
} = require("./blockchainService");
const { env } = require("../config/env");

async function listUsers(filters = {}) {
  const { page, pageSize, skip } = parsePagination(filters);
  const [items, totalItems] = await Promise.all([
    prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      skip,
      take: pageSize
    }),
    prisma.user.count()
  ]);

  return {
    items: items.map(serializeUser),
    pagination: buildPagination(page, pageSize, totalItems)
  };
}

async function createUser(payload, actor) {
  const existing = await prisma.user.findUnique({ where: { email: payload.email } });

  if (existing) {
    throw new AppError(409, "Email already exists.", "DUPLICATE_EMAIL");
  }

  const passwordHash = await bcrypt.hash(payload.password, 10);
  const user = await prisma.user.create({
    data: {
      fullName: payload.fullName,
      email: payload.email,
      passwordHash,
      role: payload.role,
      active: payload.active
    }
  });

  await logActivity({
    userId: actor.id,
    action: "CREATE_USER",
    entityType: "User",
    entityId: user.id,
    description: `Created user ${user.email}.`
  });

  return serializeUser(user);
}

async function updateUserStatus(id, active, actor) {
  const existing = await prisma.user.findUnique({ where: { id } });

  if (!existing) {
    throw new AppError(404, "User not found.", "USER_NOT_FOUND");
  }

  const user = await prisma.user.update({
    where: { id },
    data: { active }
  });

  await logActivity({
    userId: actor.id,
    action: "UPDATE_USER_STATUS",
    entityType: "User",
    entityId: user.id,
    description: `Set user ${user.email} active=${active}.`
  });

  return serializeUser(user);
}

async function updateUserWallet(id, walletAddress, actor) {
  const existing = await prisma.user.findUnique({ where: { id } });

  if (!existing) {
    throw new AppError(404, "User not found.", "USER_NOT_FOUND");
  }

  const normalizedWallet = normalizeWalletAddress(walletAddress);
  const user = await prisma.user.update({
    where: { id },
    data: {
      walletAddress: normalizedWallet
    }
  });

  await logActivity({
    userId: actor.id,
    action: "UPDATE_USER_WALLET",
    entityType: "User",
    entityId: user.id,
    description: `Saved wallet address for ${user.email}.`
  });

  return serializeUser(user);
}

async function getUserWalletStatus(id) {
  const user = await prisma.user.findUnique({ where: { id } });

  if (!user) {
    throw new AppError(404, "User not found.", "USER_NOT_FOUND");
  }

  if (!user.walletAddress) {
    return {
      enabled: env.blockchainEnabled,
      user: serializeUser(user),
      ownerWallet: null,
      onChainAuthorized: false
    };
  }

  if (!env.blockchainEnabled) {
    return {
      enabled: false,
      user: serializeUser(user),
      ownerWallet: null,
      onChainAuthorized: false
    };
  }

  const [ownerWallet, onChainAuthorized] = await Promise.all([
    getContractOwner(),
    isAuthorizedTechnicianOnChain(user.walletAddress)
  ]);

  return {
    enabled: true,
    user: serializeUser(user),
    ownerWallet,
    onChainAuthorized,
    matchesOwnerWallet:
      ownerWallet.toLowerCase() === String(user.walletAddress).toLowerCase()
  };
}

module.exports = {
  listUsers,
  createUser,
  updateUserStatus,
  updateUserWallet,
  getUserWalletStatus
};
