require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const prisma = new PrismaClient();

async function createBackup() {
  try {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupDir = path.join(process.cwd(), 'backups', timestamp);
    
    // Create backup directory
    if (!fs.existsSync(backupDir)) {
      fs.mkdirSync(backupDir, { recursive: true });
    }
    
    console.log(`[backup] Creating backup in ${backupDir}...`);
    
    // Backup database data (export all tables)
    const backupData = {};
    
    try {
      backupData.User = await prisma.user.findMany();
      console.log(`[backup] Exported ${backupData.User.length} records from User`);
    } catch (err) {
      console.warn(`[backup] Warning: Could not export User: ${err.message}`);
    }
    
    try {
      backupData.Role = await prisma.role.findMany();
      console.log(`[backup] Exported ${backupData.Role.length} records from Role`);
    } catch (err) {
      console.warn(`[backup] Warning: Could not export Role: ${err.message}`);
    }
    
    try {
      backupData.Capability = await prisma.capability.findMany();
      console.log(`[backup] Exported ${backupData.Capability.length} records from Capability`);
    } catch (err) {
      console.warn(`[backup] Warning: Could not export Capability: ${err.message}`);
    }
    
    try {
      backupData.RoleCapability = await prisma.roleCapability.findMany();
      console.log(`[backup] Exported ${backupData.RoleCapability.length} records from RoleCapability`);
    } catch (err) {
      console.warn(`[backup] Warning: Could not export RoleCapability: ${err.message}`);
    }
    
    try {
      backupData.UserRole = await prisma.userRole.findMany();
      console.log(`[backup] Exported ${backupData.UserRole.length} records from UserRole`);
    } catch (err) {
      console.warn(`[backup] Warning: Could not export UserRole: ${err.message}`);
    }
    
    try {
      backupData.Resource = await prisma.resource.findMany();
      console.log(`[backup] Exported ${backupData.Resource.length} records from Resource`);
    } catch (err) {
      console.warn(`[backup] Warning: Could not export Resource: ${err.message}`);
    }
    
    try {
      backupData.Permission = await prisma.permission.findMany();
      console.log(`[backup] Exported ${backupData.Permission.length} records from Permission`);
    } catch (err) {
      console.warn(`[backup] Warning: Could not export Permission: ${err.message}`);
    }
    
    try {
      backupData.Rule = await prisma.rule.findMany();
      console.log(`[backup] Exported ${backupData.Rule.length} records from Rule`);
    } catch (err) {
      console.warn(`[backup] Warning: Could not export Rule: ${err.message}`);
    }
    
    try {
      backupData.Device = await prisma.device.findMany();
      console.log(`[backup] Exported ${backupData.Device.length} records from Device`);
    } catch (err) {
      console.warn(`[backup] Warning: Could not export Device: ${err.message}`);
    }
    
    try {
      backupData.AccessLog = await prisma.accessLog.findMany();
      console.log(`[backup] Exported ${backupData.AccessLog.length} records from AccessLog`);
    } catch (err) {
      console.warn(`[backup] Warning: Could not export AccessLog: ${err.message}`);
    }
    
    try {
      backupData.AuditLog = await prisma.auditLog.findMany();
      console.log(`[backup] Exported ${backupData.AuditLog.length} records from AuditLog`);
    } catch (err) {
      console.warn(`[backup] Warning: Could not export AuditLog: ${err.message}`);
    }
    
    try {
      backupData.RefreshToken = await prisma.refreshToken.findMany();
      console.log(`[backup] Exported ${backupData.RefreshToken.length} records from RefreshToken`);
    } catch (err) {
      console.warn(`[backup] Warning: Could not export RefreshToken: ${err.message}`);
    }
    
    // Write JSON backup
    const backupFile = path.join(backupDir, 'database.json');
    fs.writeFileSync(backupFile, JSON.stringify(backupData, null, 2));
    console.log(`[backup] Database backup written to ${backupFile}`);
    
    // Backup encrypted logs if they exist
    const logDir = path.join(process.cwd(), 'logs');
    if (fs.existsSync(logDir)) {
      const logBackupDir = path.join(backupDir, 'logs');
      if (!fs.existsSync(logBackupDir)) {
        fs.mkdirSync(logBackupDir, { recursive: true });
      }
      
      const logFiles = fs.readdirSync(logDir);
      for (const file of logFiles) {
        const srcPath = path.join(logDir, file);
        const destPath = path.join(logBackupDir, file);
        fs.copyFileSync(srcPath, destPath);
        console.log(`[backup] Copied log file: ${file}`);
      }
    }
    
    // Create backup manifest
    const manifest = {
      timestamp: new Date().toISOString(),
      version: '1.0',
      tables: Object.keys(backupData),
      recordCounts: Object.fromEntries(
        Object.entries(backupData).map(([table, data]) => [table, data.length])
      )
    };
    
    const manifestFile = path.join(backupDir, 'manifest.json');
    fs.writeFileSync(manifestFile, JSON.stringify(manifest, null, 2));
    
    // Prune old backups (keep last 5)
    const backupsRoot = path.join(process.cwd(), 'backups');
    if (fs.existsSync(backupsRoot)) {
      const backups = fs.readdirSync(backupsRoot)
        .map(name => ({
          name,
          path: path.join(backupsRoot, name),
          time: fs.statSync(path.join(backupsRoot, name)).mtime
        }))
        .sort((a, b) => b.time - a.time);
      
      if (backups.length > 5) {
        const toDelete = backups.slice(5);
        for (const backup of toDelete) {
          fs.rmSync(backup.path, { recursive: true, force: true });
          console.log(`[backup] Deleted old backup: ${backup.name}`);
        }
      }
    }
    
    console.log(`[backup] Backup complete -> ${backupDir}`);
    console.log(`[backup] Manifest: ${manifestFile}`);
    
  } catch (error) {
    console.error('[backup]  Error:', error.message);
    if (error.code) {
      console.error(`   Error code: ${error.code}`);
    }
    if (process.env.NODE_ENV === 'development') {
      console.error('   Stack:', error.stack);
    }
    process.exit(1);
  } finally {
    try {
      await prisma.$disconnect();
    } catch (disconnectError) {
      console.error('  Warning: Error disconnecting from database:', disconnectError.message);
    }
  }
}

// Run backup
createBackup();

