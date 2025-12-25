const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  console.log('Assigning alice to editor role...');

  // Find alice user
  const alice = await prisma.user.findUnique({
    where: { username: 'alice' }
  });

  if (!alice) {
    console.error('User alice not found!');
    return;
  }

  // Find editor role
  const editorRole = await prisma.role.findUnique({
    where: { name: 'editor' }
  });

  if (!editorRole) {
    console.error('Editor role not found!');
    return;
  }

  // Check if alice already has this role
  const existingAssignment = await prisma.userRole.findFirst({
    where: {
      userId: alice.id,
      roleId: editorRole.id
    }
  });

  if (existingAssignment) {
    console.log('Alice is already assigned to the editor role!');
    return;
  }

  // Assign alice to editor role
  await prisma.userRole.create({
    data: {
      userId: alice.id,
      roleId: editorRole.id,
      reason: 'Assigned via script for testing RBAC'
    }
  });

  console.log('Successfully assigned alice to editor role!');
  console.log('Alice now has the following capabilities: create_resource, read_resource, update_resource');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });




