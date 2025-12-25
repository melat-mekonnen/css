const { checkRBAC } = require('../services/accessControlService');

module.exports = function capabilityMw(requiredCapability) {
  console.log('capabilityMw: Initializing for capability:', requiredCapability);
  return async (req, res, next) => {
    console.log('capabilityMw: Executing for user', req.user?.username, 'checking capability:', requiredCapability);
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const hasCapability = await checkRBAC(req.user, requiredCapability);

    if (hasCapability) {
      next();
    } else {
      res.status(403).json({ error: `Forbidden: Missing capability - ${requiredCapability}` });
    }
  };
};

