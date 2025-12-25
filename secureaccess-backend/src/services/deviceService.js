const crypto = require('crypto');
const prisma = require('../prismaClient');
const { logAccess } = require('./logService');

function generateApiKey() {
  return crypto.randomBytes(32).toString('hex');
}

async function registerDevice({ name, type, location, config }) {
  const apiKey = generateApiKey();
  const device = await prisma.device.create({
    data: {
      name,
      type,
      location,
      config,
      apiKeyHash: crypto.createHash('sha256').update(apiKey).digest('hex')
    }
  });
  return { device, apiKey };
}

async function verifyBadge({ deviceId, badgeId, user }) {
  const status = user ? 'granted' : 'denied';
  const reason = user ? 'User verified' : 'Badge not recognized';
  await logAccess({
    deviceId,
    userId: user?.id,
    badgeId,
    status,
    reason,
    details: { badgeId }
  });
  return { allowed: !!user, reason };
}

module.exports = { registerDevice, verifyBadge };

