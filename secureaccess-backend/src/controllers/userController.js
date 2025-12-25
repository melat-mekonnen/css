const prisma = require('../prismaClient');
const { logAudit } = require('../services/logService');

module.exports = {
  async me(req, res) {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      include: { roles: { include: { role: true } } }
    });
    res.json(user);
  },
  async list(_req, res) {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        username: true,
        email: true,
        label: true,
        createdAt: true,
        roles: { include: { role: true } }
      }
    });
    res.json(users);
  },
  async update(req, res) {
    const { id } = req.params;
    if (Number(id) !== req.user.id && !req.user.roles.some((r) => r.role.name === 'admin')) {
      return res.status(403).json({ error: 'Forbidden' });
    }
    const data = await prisma.user.update({
      where: { id: Number(id) },
      data: req.body
    });
    await logAudit({
      username: req.user.username,
      action: 'UPDATE_PROFILE',
      ip: req.ip,
      details: { targetId: id }
    });
    res.json(data);
  },
  async assignRole(req, res) {
    const { id } = req.params;
    const { roleId } = req.body;
    const assignment = await prisma.userRole.create({
      data: { userId: Number(id), roleId }
    });
    await logAudit({
      username: req.user.username,
      action: 'ASSIGN_ROLE',
      ip: req.ip,
      details: { targetId: id, roleId }
    });
    res.status(201).json(assignment);
  }
};

