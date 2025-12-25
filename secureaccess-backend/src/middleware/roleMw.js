module.exports = function roleMw(requiredRoles = []) {
  return (req, res, next) => {
    const userRoles = req.user?.roles?.map((ur) => ur.role.name) || [];
    if (!requiredRoles.length || requiredRoles.some((role) => userRoles.includes(role))) {
      return next();
    }
    return res.status(403).json({ error: 'Forbidden' });
  };
};

