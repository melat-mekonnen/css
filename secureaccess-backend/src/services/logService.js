const prisma = require('../prismaClient');
const { audit } = require('../utils/logger');

async function logAudit({ username, action, ip, details }) {
  await prisma.auditLog.create({
    data: {
      username,
      action,
      ip,
      details
    }
  });
  audit(username, ip, action, details);
}

async function logAccess({ deviceId, userId, badgeId, status, reason, details }) {
  return prisma.accessLog.create({
    data: {
      deviceId,
      userId,
      badgeId,
      status,
      reason,
      details
    }
  });
}

module.exports = { logAudit, logAccess };

