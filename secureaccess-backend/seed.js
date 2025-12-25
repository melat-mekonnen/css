const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database with roles and capabilities...');

  // Create capabilities
  const capabilities = [
    { action: 'create_resource', description: 'Can create new resources' },
    { action: 'read', description: 'Can read/view resources' },
    { action: 'write', description: 'Can update existing resources' },
    { action: 'delete', description: 'Can delete resources' },
    { action: 'execute', description: 'Can execute resources' },
    { action: 'manage_users', description: 'Can manage user accounts' },
    { action: 'manage_roles', description: 'Can manage roles and permissions' },
    { action: 'view_audit_logs', description: 'Can view audit logs' },
    // Keep the old ones for backward compatibility
    { action: 'read_resource', description: 'Can read/view resources (legacy)' },
    { action: 'update_resource', description: 'Can update existing resources (legacy)' },
    { action: 'delete_resource', description: 'Can delete resources (legacy)' },
  ];

  for (const cap of capabilities) {
    await prisma.capability.upsert({
      where: { action: cap.action },
      update: {},
      create: cap,
    });
  }

  // Create roles
  const roles = [
    { name: 'admin', description: 'Full system administrator' },
    { name: 'editor', description: 'Can create and edit resources' },
    { name: 'viewer', description: 'Can only view resources' },
  ];

  for (const role of roles) {
    await prisma.role.upsert({
      where: { name: role.name },
      update: {},
      create: role,
    });
  }

  // Assign capabilities to roles
  const adminRole = await prisma.role.findUnique({ where: { name: 'admin' } });
  const editorRole = await prisma.role.findUnique({ where: { name: 'editor' } });
  const viewerRole = await prisma.role.findUnique({ where: { name: 'viewer' } });

  const createResourceCap = await prisma.capability.findUnique({ where: { action: 'create_resource' } });
  const readResourceCap = await prisma.capability.findUnique({ where: { action: 'read_resource' } });
  const updateResourceCap = await prisma.capability.findUnique({ where: { action: 'update_resource' } });
  const deleteResourceCap = await prisma.capability.findUnique({ where: { action: 'delete_resource' } });
  const manageUsersCap = await prisma.capability.findUnique({ where: { action: 'manage_users' } });
  const manageRolesCap = await prisma.capability.findUnique({ where: { action: 'manage_roles' } });
  const viewAuditCap = await prisma.capability.findUnique({ where: { action: 'view_audit_logs' } });

  // Get the new frontend-compatible capabilities
  const readCap = await prisma.capability.findUnique({ where: { action: 'read' } });
  const writeCap = await prisma.capability.findUnique({ where: { action: 'write' } });
  const deleteCap = await prisma.capability.findUnique({ where: { action: 'delete' } });
  const executeCap = await prisma.capability.findUnique({ where: { action: 'execute' } });

  // Create role-capability assignments (check for existing first)
  const adminCaps = [
    { roleId: adminRole.id, capabilityId: createResourceCap.id },
    { roleId: adminRole.id, capabilityId: readResourceCap.id },
    { roleId: adminRole.id, capabilityId: updateResourceCap.id },
    { roleId: adminRole.id, capabilityId: deleteResourceCap.id },
    { roleId: adminRole.id, capabilityId: manageUsersCap.id },
    { roleId: adminRole.id, capabilityId: manageRolesCap.id },
    { roleId: adminRole.id, capabilityId: viewAuditCap.id },
    // Add frontend-compatible actions
    readCap ? { roleId: adminRole.id, capabilityId: readCap.id } : null,
    writeCap ? { roleId: adminRole.id, capabilityId: writeCap.id } : null,
    deleteCap ? { roleId: adminRole.id, capabilityId: deleteCap.id } : null,
    executeCap ? { roleId: adminRole.id, capabilityId: executeCap.id } : null,
  ].filter(Boolean); // Remove null values

  const editorCaps = [
    { roleId: editorRole.id, capabilityId: createResourceCap.id },
    { roleId: editorRole.id, capabilityId: readResourceCap.id },
    { roleId: editorRole.id, capabilityId: updateResourceCap.id },
    // Add frontend-compatible actions
    readCap ? { roleId: editorRole.id, capabilityId: readCap.id } : null,
    writeCap ? { roleId: editorRole.id, capabilityId: writeCap.id } : null,
  ].filter(Boolean);

  const viewerCaps = [
    { roleId: viewerRole.id, capabilityId: readResourceCap.id },
    // Add frontend-compatible read action
    readCap ? { roleId: viewerRole.id, capabilityId: readCap.id } : null,
  ].filter(Boolean);

  // Combine all assignments
  const allAssignments = [...adminCaps, ...editorCaps, ...viewerCaps];

  for (const assignment of allAssignments) {
    // Check if this assignment already exists
    const existing = await prisma.roleCapability.findFirst({
      where: {
        roleId: assignment.roleId,
        capabilityId: assignment.capabilityId
      }
    });

    if (!existing) {
      await prisma.roleCapability.create({
        data: assignment
      });
    }
  }

  console.log('Database seeded successfully!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
