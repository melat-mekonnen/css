const prisma = require('../prismaClient');
const accessControl = require('../services/accessControlService');

module.exports = {
  async testAccess(req, res) {
    try {
      const { resourceId, action = 'read', constraints = {} } = req.body;
      
      if (!resourceId) {
        return res.status(400).json({ error: 'Resource ID is required' });
      }

      const resource = await prisma.resource.findUnique({
        where: { id: Number(resourceId) },
        include: { 
          permissions: {
            include: {
              grantee: {
                select: {
                  id: true,
                  username: true
                }
              }
            }
          }, 
          rules: true 
        }
      });

      if (!resource) {
        return res.status(404).json({ error: 'Resource not found' });
      }

      // Get full user data with roles
      const user = await prisma.user.findUnique({
        where: { id: req.user.id },
        include: {
          roles: {
            include: {
              role: {
                include: {
                  capabilities: {
                    include: {
                      capability: true
                    }
                  }
                }
              }
            }
          }
        }
      });

      // Test each policy individually
      const [mac, dac, rbac, rubac] = await Promise.all([
        accessControl.checkMAC(user, resource),
        accessControl.checkDAC(user, resource, action),
        accessControl.checkRBAC(user, action),
        accessControl.checkRuBAC(user, resource)
      ]);
      
      const abac = accessControl.checkABAC(user, resource, constraints);
      
      // Final authorization decision
      const authorized = await accessControl.authorize({
        user,
        resource,
        action,
        constraints
      });

      // Get label levels for display
      const LABELS = ['Public', 'Internal', 'Confidential', 'Secret'];
      const userLabelLevel = LABELS.indexOf(user.label || 'Public');
      const resourceLabelLevel = LABELS.indexOf(resource.label || 'Public');

      res.json({
        authorized,
        policies: {
          MAC: {
            result: mac,
            description: 'Mandatory Access Control - User label must be >= Resource label',
            userLabel: user.label,
            userLabelLevel,
            resourceLabel: resource.label,
            resourceLabelLevel,
            passed: mac
          },
          DAC: {
            result: dac,
            description: 'Discretionary Access Control - User must be owner or have explicit permission',
            isOwner: resource.ownerId === user.id,
            hasPermission: resource.permissions.some(p => p.granteeUserId === user.id),
            userPermissions: resource.permissions
              .filter(p => p.granteeUserId === user.id)
              .map(p => ({
                id: p.id,
                actions: p.actions,
                actionsList: p.actions.split(',').map(a => a.trim())
              })),
            requiredAction: action,
            actionAllowed: resource.permissions
              .filter(p => p.granteeUserId === user.id)
              .some(p => p.actions.split(',').map(a => a.trim()).includes(action)),
            passed: dac
          },
          RBAC: {
            result: rbac,
            description: 'Role-Based Access Control - User role must have the required capability',
            userRoles: user.roles.map(r => r.role.name),
            requiredAction: action,
            passed: rbac
          },
          RuBAC: {
            result: rubac,
            description: 'Rule-Based Access Control - All active rules must pass',
            activeRules: resource.rules.filter(r => r.active).map(r => ({
              type: r.type,
              expression: r.expression
            })),
            passed: rubac
          },
          ABAC: {
            result: abac,
            description: 'Attribute-Based Access Control - User/resource attributes must match constraints',
            userAttributes: user.attributes || {},
            resourceAttributes: resource.attributes || {},
            constraints,
            passed: abac
          }
        },
        resource: {
          id: resource.id,
          name: resource.name,
          label: resource.label,
          ownerId: resource.ownerId
        },
        user: {
          id: user.id,
          username: user.username,
          label: user.label,
          attributes: user.attributes
        }
      });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  },

  async listResources(req, res) {
    try {
      const resources = await prisma.resource.findMany({
        include: {
          owner: {
            select: {
              id: true,
              username: true,
              label: true
            }
          },
          permissions: {
            include: {
              grantee: {
                select: {
                  id: true,
                  username: true
                }
              }
            }
          },
          rules: {
            where: { active: true }
          }
        },
        orderBy: { createdAt: 'desc' }
      });
      res.json(resources);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }
};








