require('dotenv').config({ path: require('path').resolve(process.cwd(), '.env') });
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function setupAdmin() {
  try {
    // Test database connection
    await prisma.$connect();
    console.log('Database connected');
    // Create admin role if it doesn't exist
    let adminRole = await prisma.role.findUnique({ where: { name: 'admin' } });
    if (!adminRole) {
      adminRole = await prisma.role.create({
        data: {
          name: 'admin',
          description: 'System Administrator with full access'
        }
      });
      console.log(' Admin role created');
    } else {
      console.log(' Admin role already exists');
    }

    // Get the first user (or specify username)
    const username = process.argv[2] || 'testuser1';
    const user = await prisma.user.findUnique({ where: { username } });
    
    if (!user) {
      console.log(`User "${username}" not found. Please create the user first.`);
      process.exit(1);
    }

    // Check if user already has admin role
    const existingRole = await prisma.userRole.findFirst({
      where: { userId: user.id, roleId: adminRole.id }
    });

    if (existingRole) {
      console.log(`User "${username}" already has admin role`);
    } else {
      // Assign admin role to user
      await prisma.userRole.create({
        data: {
          userId: user.id,
          roleId: adminRole.id,
          reason: 'Initial admin setup'
        }
      });
      console.log(` Admin role assigned to user "${username}"`);
    }

    console.log('\nSetup complete! You can now use this user\'s token as admin token.');
    console.log(`   User ID: ${user.id}`);
    console.log(`   Username: ${user.username}`);
  } catch (error) {
    console.error('Error:', error.message);
    if (error.code === 'P1001') {
      console.error('   Database connection failed. Check your DATABASE_URL in .env file.');
    } else if (error.code === 'P2002') {
      console.error('   Unique constraint violation. Role or user role may already exist.');
    } else {
      console.error('   Full error:', error);
    }
    process.exit(1);
  } finally {
    try {
      await prisma.$disconnect();
    } catch (disconnectError) {
      console.error('Warning: Error disconnecting from database:', disconnectError.message);
    }
  }
}

setupAdmin();

