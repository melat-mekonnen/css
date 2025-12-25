const prisma = require('../prismaClient');
const access = require('../services/accessControlService');
const { logAudit } = require('../services/logService');

module.exports = {
  async create(req, res) {
    console.log('resourceController.create: Attempting to create resource.', req.user?.username);
    try {
      // Validate required fields
      if (!req.body.name || !req.body.data) {
        return res.status(400).json({ error: 'Name and data fields are required' });
      }

      // Validate time format if provided - STRICT 24-hour format (00:00 to 23:59)
      if (req.body.accessTimeFrom || req.body.accessTimeTo) {
        // Strict 24-hour format validation: HH:MM where HH is 00-23, MM is 00-59
        // NO 12-hour format conversion - must be 24-hour format only
        const time24HourRegex = /^([01][0-9]|2[0-3]):[0-5][0-9]$/;
        
        // Normalize times (remove seconds if present, ensure 2-digit hours)
        let fromTime = req.body.accessTimeFrom ? String(req.body.accessTimeFrom).trim() : '';
        let toTime = req.body.accessTimeTo ? String(req.body.accessTimeTo).trim() : '';
        
        // Remove seconds if present (convert HH:MM:SS to HH:MM)
        if (fromTime && fromTime.includes(':') && fromTime.split(':').length === 3) {
          fromTime = fromTime.substring(0, 5);
        }
        if (toTime && toTime.includes(':') && toTime.split(':').length === 3) {
          toTime = toTime.substring(0, 5);
        }
        
        // Ensure 2-digit format (pad single digit hours)
        if (fromTime && fromTime.match(/^\d:[0-5]\d$/)) {
          fromTime = '0' + fromTime;
        }
        if (toTime && toTime.match(/^\d:[0-5]\d$/)) {
          toTime = '0' + toTime;
        }
        
        // Validate strict 24-hour format (00:00 to 23:59)
        if (fromTime && !time24HourRegex.test(fromTime)) {
          return res.status(400).json({ 
            error: `Invalid accessTimeFrom format: "${req.body.accessTimeFrom}". Must be 24-hour format HH:MM (00:00 to 23:59). Example: 09:00 for 9 AM, 21:00 for 9 PM. No 12-hour format accepted.` 
          });
        }
        if (toTime && !time24HourRegex.test(toTime)) {
          return res.status(400).json({ 
            error: `Invalid accessTimeTo format: "${req.body.accessTimeTo}". Must be 24-hour format HH:MM (00:00 to 23:59). Example: 17:00 for 5 PM, 23:00 for 11 PM. No 12-hour format accepted.` 
          });
        }
        
        // Validate time range
        if (fromTime && toTime) {
          const [fromHour, fromMin] = fromTime.split(':').map(Number);
          const [toHour, toMin] = toTime.split(':').map(Number);
          
          // Ensure hours are in valid 24-hour range
          if (fromHour < 0 || fromHour > 23 || toHour < 0 || toHour > 23) {
            return res.status(400).json({ error: 'Hours must be between 00 and 23 (24-hour format)' });
          }
          if (fromMin < 0 || fromMin > 59 || toMin < 0 || toMin > 59) {
            return res.status(400).json({ error: 'Minutes must be between 00 and 59' });
          }
          
          const fromMinutes = fromHour * 60 + fromMin;
          const toMinutes = toHour * 60 + toMin;
          if (fromMinutes >= toMinutes) {
            return res.status(400).json({ error: 'accessTimeFrom must be before accessTimeTo' });
          }
        }
        
        // Update req.body with normalized times (guaranteed 24-hour format)
        if (req.body.accessTimeFrom) req.body.accessTimeFrom = fromTime;
        if (req.body.accessTimeTo) req.body.accessTimeTo = toTime;
      }

      // Create the resource
      const resource = await prisma.resource.create({
        data: {
          name: req.body.name,
          data: req.body.data,
          label: req.body.label || 'Public',
          attributes: req.body.attributes || null,
          ownerId: req.user.id
        }
      });

      // Create time-based RuBAC rule if time constraints are provided
      // Only create rule if BOTH times are provided and not empty
      const fromTimeStr = req.body.accessTimeFrom ? String(req.body.accessTimeFrom).trim() : '';
      const toTimeStr = req.body.accessTimeTo ? String(req.body.accessTimeTo).trim() : '';
      
      if (fromTimeStr && toTimeStr && fromTimeStr !== '' && toTimeStr !== '') {
        // Normalize time format (HTML time input sends HH:MM, but handle HH:MM:SS too)
        let fromTime = fromTimeStr;
        let toTime = toTimeStr;
        
        // Remove seconds if present (convert HH:MM:SS to HH:MM)
        if (fromTime.includes(':') && fromTime.split(':').length === 3) {
          fromTime = fromTime.substring(0, 5);
        }
        if (toTime.includes(':') && toTime.split(':').length === 3) {
          toTime = toTime.substring(0, 5);
        }
        
        console.log('Creating time rule:', { 
          fromTime, 
          toTime, 
          resourceId: resource.id,
          originalFrom: req.body.accessTimeFrom,
          originalTo: req.body.accessTimeTo
        });
        
        try {
          const rule = await prisma.rule.create({
            data: {
              type: 'time',
              expression: {
                from: fromTime,
                to: toTime
              },
              resourceId: resource.id,
              createdBy: req.user.id,
              active: true
            }
          });
          console.log('Time rule created successfully:', rule.id, rule);
        } catch (ruleError) {
          console.error('Error creating time rule:', ruleError);
          console.error('Rule error details:', {
            message: ruleError.message,
            code: ruleError.code,
            meta: ruleError.meta
          });
          // Don't fail the resource creation if rule creation fails
          // Just log the error
        }
      } else {
        console.log('Time rule creation skipped:', {
          hasFrom: !!req.body.accessTimeFrom,
          hasTo: !!req.body.accessTimeTo,
          fromTimeStr,
          toTimeStr
        });
      }

      await logAudit({
        username: req.user.username,
        action: 'CREATE_RESOURCE',
        ip: req.ip,
        details: { 
          resourceId: resource.id,
          hasTimeRule: !!(req.body.accessTimeFrom || req.body.accessTimeTo)
        }
      });

      // Fetch resource with its rules for response
      const resourceWithRules = await prisma.resource.findUnique({
        where: { id: resource.id },
        include: {
          rules: {
            where: { active: true },
            select: {
              id: true,
              type: true,
              expression: true,
              active: true
            }
          }
        }
      });

      res.status(201).json(resourceWithRules);
    } catch (error) {
      console.error('Error creating resource:', error);
      res.status(500).json({ error: error.message || 'Failed to create resource' });
    }
  },
  async read(req, res) {
    const resource = await prisma.resource.findUnique({
      where: { id: Number(req.params.id) },
      include: {
        rules: {
          where: { active: true, type: 'time' },
          select: {
            id: true,
            type: true,
            expression: true,
            active: true
          }
        }
      }
    });
    if (!resource) return res.status(404).json({ error: 'Not found' });
    const allowed = await access.authorize({
      user: req.user,
      resource,
      action: 'read',
      constraints: req.query
    });
    if (!allowed) return res.status(403).json({ error: 'Forbidden' });
    res.json(resource);
  },
  async update(req, res) {
    const resource = await prisma.resource.findUnique({ where: { id: Number(req.params.id) } });
    if (!resource) return res.status(404).json({ error: 'Not found' });
    if (resource.ownerId !== req.user.id) {
      return res.status(403).json({ error: 'Owner only' });
    }

    // Extract time rule fields from request body
    let accessTimeFrom = req.body.accessTimeFrom;
    let accessTimeTo = req.body.accessTimeTo;
    const resourceData = { ...req.body };
    delete resourceData.accessTimeFrom;
    delete resourceData.accessTimeTo;

    // Validate and normalize time format if provided - STRICT 24-hour format
    if (accessTimeFrom !== undefined || accessTimeTo !== undefined) {
      // Handle null values (for removing restrictions)
      if (accessTimeFrom === null && accessTimeTo === null) {
        // This is fine - we'll remove the rule
      } else if (accessTimeFrom && accessTimeTo) {
        // Strict 24-hour format validation: HH:MM where HH is 00-23, MM is 00-59
        const time24HourRegex = /^([01][0-9]|2[0-3]):[0-5][0-9]$/;
        
        // Normalize time format (remove seconds if present, ensure 2-digit hours)
        let fromTimeStr = String(accessTimeFrom).trim();
        let toTimeStr = String(accessTimeTo).trim();
        
        // Remove seconds if present (convert HH:MM:SS to HH:MM)
        if (fromTimeStr.includes(':') && fromTimeStr.split(':').length === 3) {
          fromTimeStr = fromTimeStr.substring(0, 5);
        }
        if (toTimeStr.includes(':') && toTimeStr.split(':').length === 3) {
          toTimeStr = toTimeStr.substring(0, 5);
        }
        
        // Ensure 2-digit format (pad single digit hours)
        if (fromTimeStr && fromTimeStr.match(/^\d:[0-5]\d$/)) {
          fromTimeStr = '0' + fromTimeStr;
        }
        if (toTimeStr && toTimeStr.match(/^\d:[0-5]\d$/)) {
          toTimeStr = '0' + toTimeStr;
        }
        
        // Validate strict 24-hour format (00:00 to 23:59)
        if (!time24HourRegex.test(fromTimeStr)) {
          return res.status(400).json({ 
            error: `Invalid accessTimeFrom format: "${accessTimeFrom}". Must be 24-hour format HH:MM (00:00 to 23:59). Example: 09:00 for 9 AM, 21:00 for 9 PM. No 12-hour format accepted.` 
          });
        }
        if (!time24HourRegex.test(toTimeStr)) {
          return res.status(400).json({ 
            error: `Invalid accessTimeTo format: "${accessTimeTo}". Must be 24-hour format HH:MM (00:00 to 23:59). Example: 17:00 for 5 PM, 23:00 for 11 PM. No 12-hour format accepted.` 
          });
        }
        
        // Validate time range
        const [fromHour, fromMin] = fromTimeStr.split(':').map(Number);
        const [toHour, toMin] = toTimeStr.split(':').map(Number);
        
        // Ensure hours are in valid 24-hour range
        if (fromHour < 0 || fromHour > 23 || toHour < 0 || toHour > 23) {
          return res.status(400).json({ error: 'Hours must be between 00 and 23 (24-hour format)' });
        }
        if (fromMin < 0 || fromMin > 59 || toMin < 0 || toMin > 59) {
          return res.status(400).json({ error: 'Minutes must be between 00 and 59' });
        }
        
        const fromMinutes = fromHour * 60 + fromMin;
        const toMinutes = toHour * 60 + toMin;
        if (fromMinutes >= toMinutes) {
          return res.status(400).json({ error: 'accessTimeFrom must be before accessTimeTo' });
        }
        
        // Update normalized times (guaranteed 24-hour format)
        accessTimeFrom = fromTimeStr;
        accessTimeTo = toTimeStr;
      } else {
        return res.status(400).json({ error: 'Both accessTimeFrom and accessTimeTo must be provided together, or both set to null to remove restrictions' });
      }
    }

    // Update the resource
    const updated = await prisma.resource.update({
      where: { id: resource.id },
      data: resourceData
    });

    // Handle time rule update
    if (accessTimeFrom !== undefined || accessTimeTo !== undefined) {
      console.log('Update Resource: Processing time rule update for resource', resource.id);

      // Deactivate all existing active time rules for this resource first
      const existingActiveTimeRules = await prisma.rule.findMany({
        where: {
          resourceId: resource.id,
          type: 'time',
          active: true
        }
      });

      if (existingActiveTimeRules.length > 0) {
        console.log('Update Resource: Deactivating', existingActiveTimeRules.length, 'existing active time rules for resource', resource.id);
        await prisma.rule.updateMany({
          where: {
            id: { in: existingActiveTimeRules.map(rule => rule.id) }
          },
          data: { active: false }
        });
        console.log('Update Resource: All existing active time rules deactivated.');
      }

      // If new time values are provided, create a new rule
      if (accessTimeFrom !== null && accessTimeTo !== null) {
        console.log('Update Resource: Creating new time rule for resource', resource.id, 'with expression:', { from: accessTimeFrom, to: accessTimeTo });
        const newRule = await prisma.rule.create({
          data: {
            type: 'time',
            expression: {
              from: accessTimeFrom,
              to: accessTimeTo
            },
            resourceId: resource.id,
            createdBy: req.user.id,
            active: true
          }
        });
        console.log('Update Resource: New time rule created with ID:', newRule.id);
      } else {
        console.log('Update Resource: Time restrictions removed (accessTimeFrom and accessTimeTo were null).');
      }
    }

    // Fetch updated resource with rules
    const resourceWithRules = await prisma.resource.findUnique({
      where: { id: resource.id },
      include: {
        rules: {
          where: { active: true },
          select: {
            id: true,
            type: true,
            expression: true,
            active: true
          }
        }
      }
    });

    console.log('Update Resource: Final resource with rules for response:', JSON.stringify(resourceWithRules.rules, null, 2));
    res.json(resourceWithRules);
  },
  async remove(req, res) {
    const resource = await prisma.resource.findUnique({ where: { id: Number(req.params.id) } });
    if (!resource) return res.status(404).json({ error: 'Not found' });
    if (resource.ownerId !== req.user.id) {
      return res.status(403).json({ error: 'Owner only' });
    }
    await prisma.resource.delete({ where: { id: resource.id } });
    res.status(204).send();
  },
  async permissions(req, res) {
    const resource = await prisma.resource.findUnique({ where: { id: Number(req.params.id) } });
    if (!resource || resource.ownerId !== req.user.id) {
      return res.status(403).json({ error: 'Owner only' });
    }
    const perm = await prisma.permission.create({
      data: {
        resourceId: resource.id,
        granteeUserId: req.body.granteeUserId,
        actions: req.body.actions,
        grantedBy: req.user.id
      }
    });
    res.status(201).json(perm);
  },
  async getPermissions(req, res) {
    const resource = await prisma.resource.findUnique({
      where: { id: Number(req.params.id) },
      include: {
        permissions: {
          include: {
            grantee: {
              select: {
                id: true,
                username: true,
                email: true
              }
            }
          }
        }
      }
    });
    if (!resource) {
      return res.status(404).json({ error: 'Resource not found' });
    }
    // Only owner can see permissions
    if (resource.ownerId !== req.user.id) {
      return res.status(403).json({ error: 'Owner only' });
    }
    res.json(resource.permissions);
  },
  async deletePermission(req, res) {
    const { id, permissionId } = req.params;
    const resource = await prisma.resource.findUnique({ where: { id: Number(id) } });
    if (!resource || resource.ownerId !== req.user.id) {
      return res.status(403).json({ error: 'Owner only' });
    }
    await prisma.permission.delete({ where: { id: Number(permissionId) } });
    res.status(204).send();
  }
};
