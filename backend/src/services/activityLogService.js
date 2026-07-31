const { prisma } = require("../lib/prisma");

async function logActivity({ userId, action, entityType, entityId, description }) {
  return prisma.activityLog.create({
    data: {
      userId,
      action,
      entityType,
      entityId: String(entityId),
      description
    }
  });
}

module.exports = {
  logActivity
};

