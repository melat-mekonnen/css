const prisma = require('../prismaClient');

const LABELS = ['Public', 'Internal', 'Confidential', 'Secret'];

function labelLevel(label = 'Public') {
  return LABELS.indexOf(label);
}

async function checkMAC(user, resource) {
  // Owners can bypass MAC for their own resources (DAC takes precedence)
  if (resource.ownerId === user.id) return true;
  return labelLevel(user.label) >= labelLevel(resource.label);
}

async function checkDAC(user, resource, action) {
  if (resource.ownerId === user.id) {
    return true;
  }
  const perm = await prisma.permission.findFirst({
    where: { resourceId: resource.id, granteeUserId: user.id }
  });
  if (!perm) return false;
  return perm.actions.split(',').map((a) => a.trim()).includes(action);
}

async function checkRBAC(user, action) {
  const roles = await prisma.userRole.findMany({
    where: { userId: user.id },
    include: { role: { include: { capabilities: { include: { capability: true } } } } }
  });
  console.log('RBAC: Checking user', user.username, 'for action:', action);
  console.log('RBAC: User has', roles.length, 'roles:', roles.map(r => r.role.name));

  // If user has no roles, RBAC check fails (user must have required capability through roles)
  if (roles.length === 0) {
    console.log('RBAC: FAILED - User has no roles assigned');
    return false;
  }

  const hasCapability = roles.some((userRole) =>
    userRole.role.capabilities.some((cap) => cap.capability.action === action)
  );

  console.log('RBAC: User has required capability?', hasCapability);
  return hasCapability;
}

async function checkRuBAC(user, resource) {
  const allRules = await prisma.rule.findMany({
    where: {
      OR: [{ resourceId: resource.id }, { resourceId: null }],
      active: true
    }
  });

  const resourceSpecificTimeRules = allRules.filter(r => r.type === 'time' && r.resourceId === resource.id);
  const globalTimeRules = allRules.filter(r => r.type === 'time' && r.resourceId === null);
  const otherRules = allRules.filter(r => r.type !== 'time'); // Non-time rules are always evaluated

  let rulesToEvaluate = [];

  // Prioritize resource-specific time rules over global time rules
  if (resourceSpecificTimeRules.length > 0) {
    rulesToEvaluate = [...resourceSpecificTimeRules];
  } else {
    rulesToEvaluate = [...globalTimeRules];
  }
  
  // Add other rule types (device, threshold, etc.) which are not overridden by resource-specific counterparts
  rulesToEvaluate = [...rulesToEvaluate, ...otherRules];

  console.log('RuBAC: Evaluating rules for resource', resource.id, '. Active rules to evaluate:', rulesToEvaluate.length, rulesToEvaluate);

  const now = new Date();
  const rubacPassed = rulesToEvaluate.every((rule) => {
    const expr = rule.expression || {};
    console.log('RuBAC: Processing rule', rule.id, 'type:', rule.type, 'expression:', expr);

    if (rule.type === 'time') {
      const from = expr.from || '08:00';
      const to = expr.to || '18:00';
      const [fh, fm] = from.split(':').map(Number);
      const [th, tm] = to.split(':').map(Number);
      const cur = now.getHours() * 60 + now.getMinutes();
      const start = fh * 60 + fm;
      const end = th * 60 + tm;
      
      // Log time check for debugging
      const currentTimeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      console.log('RuBAC Time Check:', {
        resourceId: resource.id,
        currentTime: currentTimeStr,
        allowedRange: `${from} - ${to}`,
        currentMinutes: cur,
        startMinutes: start,
        endMinutes: end,
        withinRange: cur >= start && cur <= end
      });
      
      // Check if current time is within the allowed range (inclusive)
      if (cur < start || cur > end) {
        console.log('RuBAC Time Check FAILED: Current time is outside allowed range');
        return false;
      }
      console.log('RuBAC Time Check PASSED');
    }
    if (rule.type === 'device' && expr.devices?.length) {
      if (!expr.devices.includes(resource.deviceId)) return false;
    }
    if (rule.type === 'threshold' && expr.failedAttempts) {
      if (user.failedAttempts >= expr.failedAttempts) return false;
    }
    return true;
  });
  console.log('RuBAC: Overall result for resource', resource.id, ':', rubacPassed);
  return rubacPassed;
}

function checkABAC(user, resource, constraints = {}) {
  // If no ABAC constraints are provided, ABAC check should fail by default
  if (Object.keys(constraints).length === 0) {
    console.log('ABAC FAILED: No constraints provided.');
    return false;
  }

  const userAttr = user.attributes || {};
  const resAttr = resource.attributes || {};
  return Object.entries(constraints).every(([key, value]) => {
    return userAttr[key] === value || resAttr[key] === value;
  });
}

async function authorize({ user, resource, action, constraints }) {
  const [mac, dac, rbac, rubac] = await Promise.all([
    checkMAC(user, resource),
    checkDAC(user, resource, action),
    checkRBAC(user, action),
    checkRuBAC(user, resource)
  ]);
  const abac = checkABAC(user, resource, constraints);
  
  console.log('Authorize: MAC:', mac, ', DAC:', dac, ', RBAC:', rbac, ', RuBAC:', rubac, ', ABAC:', abac);
  // If DAC explicitly grants permission (owner or granted permission), allow access even if MAC blocks
  // This demonstrates that DAC can override MAC restrictions when owner grants explicit permission
  if (dac) {
    // DAC allows, but still check other policies (RBAC, RuBAC, ABAC)
    return rbac && rubac && abac;
  }
  
  // If no DAC permission, all checks must pass (including MAC)
  return mac && dac && rbac && rubac && abac;
}

module.exports = { authorize, checkMAC, checkDAC, checkRBAC, checkRuBAC, checkABAC };

