const prisma = require('../prismaClient');
const { verifyHmac } = require('../utils/crypto');
const deviceService = require('../services/deviceService');

module.exports = {
  async register(req, res) {
    const result = await deviceService.registerDevice(req.body);
    res.status(201).json(result);
  },
  async verify(req, res) {
    const { id } = req.params;
    const payload = { badgeId: req.body.badgeId, timestamp: req.body.timestamp };
    if (!verifyHmac(payload, req.headers['x-device-signature'])) {
      return res.status(401).json({ allowed: false, reason: 'Invalid signature' });
    }
    const device = await prisma.device.findUnique({ where: { id: Number(id) } });
    if (!device) return res.status(404).json({ allowed: false, reason: 'Device not found' });
    const user = await prisma.user.findFirst({ where: { attributes: { path: ['badgeId'], equals: req.body.badgeId } } });
    const decision = await deviceService.verifyBadge({ deviceId: device.id, badgeId: req.body.badgeId, user });
    res.json(decision);
  },
  async logs(req, res) {
    const logs = await prisma.accessLog.findMany({ where: { deviceId: Number(req.params.id) } });
    res.json(logs);
  }
};

