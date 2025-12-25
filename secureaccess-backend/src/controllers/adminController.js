const prisma = require('../prismaClient');

module.exports = {
  async logs(req, res) {
    const logs = await prisma.auditLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: Number(req.query.limit || 100)
    });
    res.json(logs);
  },
  async labels(req, res) {
    const { userId, label } = req.body;
    const user = await prisma.user.update({ where: { id: Number(userId) }, data: { label } });
    res.json(user);
  },
  async rules(req, res) {
    const rule = await prisma.rule.create({ data: req.body });
    res.status(201).json(rule);
  },
  async createRole(req, res) {
    const { name, description } = req.body;
    const role = await prisma.role.create({
      data: { name, description }
    });
    res.status(201).json(role);
  },
  async listRoles(req, res) {
    const roles = await prisma.role.findMany({
      include: { users: { include: { user: { select: { id: true, username: true } } } } }
    });
    res.json(roles);
  }
};

