const jwt = require('jsonwebtoken');
const config = require('../config');
const prisma = require('../prismaClient');

module.exports = async function authMw(req, res, next) {
  try {
    const authHeader = req.headers.authorization || req.cookies?.access;
    if (!authHeader) {
      return res.status(401).json({ error: 'Missing token' });
    }
    const token = authHeader.startsWith('Bearer ')
      ? authHeader.split(' ')[1]
      : authHeader;
    const payload = jwt.verify(token, config.jwtSecret);
    const user = await prisma.user.findUnique({
      where: { id: payload.uid },
      include: { roles: { include: { role: true } } }
    });
    if (!user) {
      return res.status(401).json({ error: 'User not found' });
    }
    req.user = user;
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Token expired. Please refresh your token.' });
    }
    if (err.name === 'JsonWebTokenError') {
      return res.status(401).json({ error: 'Invalid token signature' });
    }
    return res.status(401).json({ error: `Invalid token: ${err.message}` });
  }
};

