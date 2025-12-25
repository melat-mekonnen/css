# Assignment Requirements - Code Mapping

This document maps each requirement from the Computer System Security Project Two assignment to the corresponding code implementation.

---

## 1. Access Control and Authentication

### 1.1 Mandatory Access Control (MAC)

**Requirement:**
- Enforce strict access policies where access to information is determined by the system, not user discretion
- Classify data into sensitivity levels: Confidential, Internal, and Public
- Assign security labels to users and data
- Restrict access changes to only system administrators

**Implementation:**

**Database Schema** (`prisma/schema.prisma`):
```prisma
model User {
  label  String @default("Public")  // Security label: Public, Internal, Confidential, Secret
}

model Resource {
  label  String @default("Public")  // Security label for data classification
}
```

**MAC Implementation** (`src/services/accessControlService.js`):
- **Lines 3-7**: Defines label hierarchy: `['Public', 'Internal', 'Confidential', 'Secret']`
- **Lines 9-13**: `checkMAC()` function enforces MAC policy by comparing user label level with resource label level
- **Lines 78-79**: MAC check is integrated into the authorization flow

**Admin Control** (`src/controllers/adminController.js`):
- **Lines 11-15**: `labels()` endpoint allows only admins to update user security labels

---

### 1.2 Discretionary Access Control (DAC)

**Requirement:**
- Allow resource owners to grant or revoke permissions
- Enable file-level and record-level permission controls
- Maintain permission logs

**Implementation:**

**Database Schema** (`prisma/schema.prisma`):
```prisma
model Permission {
  resource      Resource @relation(...)
  grantee       User     @relation(...)
  actions       String   // e.g., "read,write"
  grantedBy     Int      // User ID who granted permission
  grantedAt     DateTime @default(now())
}
```

**DAC Implementation** (`src/services/accessControlService.js`):
- **Lines 15-24**: `checkDAC()` function checks if user owns resource or has been granted explicit permission
- **Line 87**: DAC can override MAC restrictions when owner grants permission

**Resource Controller** (`src/controllers/resourceController.js`):
- **Lines 53-66**: `permissions()` endpoint allows resource owners to grant permissions to other users
- **Lines 35-37, 47-49**: Owner-only checks for update and delete operations

**Permission Logging**: All permission grants are logged via `logAudit()` calls

---

### 1.3 Role-Based Access Control (RBAC)

**Requirement:**
- Define roles based on job responsibilities
- Assign specific access permissions to each role
- Mechanism for assigning and modifying roles
- Dynamic role changes with approvals
- Audit trail for role assignments

**Implementation:**

**Database Schema** (`prisma/schema.prisma`):
```prisma
model Role {
  name        String @unique
  description String?
  users       UserRole[]
  capabilities RoleCapability[]
}

model Capability {
  action      String @unique  // e.g., "read", "write", "approve_leave"
  description String?
}

model UserRole {
  role      Role
  user      User
  reason    String?      // Reason for role assignment
  createdAt DateTime     // Audit trail
}
```

**RBAC Implementation** (`src/services/accessControlService.js`):
- **Lines 26-36**: `checkRBAC()` function checks if user has required role capabilities
- **Lines 80, 89**: RBAC check integrated into authorization flow

**Role Middleware** (`src/middleware/roleMw.js`):
- **Lines 1-9**: Middleware to enforce role-based access on routes

**Admin Controller** (`src/controllers/adminController.js`):
- **Lines 20-25**: `createRole()` - Create new roles
- **Lines 27-32**: `listRoles()` - View roles and their assignments

**Audit Trail**: Role assignments are tracked via `UserRole.createdAt` and `reason` fields

---

### 1.4 Rule-Based Access Control (RuBAC)

**Requirement:**
- Define rules based on conditions (time, location, device)
- Example: Deny access outside working hours
- Conditional rules like "only HR Managers can approve leave requests exceeding 10 days"

**Implementation:**

**Database Schema** (`prisma/schema.prisma`):
```prisma
model Rule {
  type        String   // time | location | device | threshold
  expression  Json     // Rule conditions
  resource    Resource?
  active      Boolean  @default(true)
}
```

**RuBAC Implementation** (`src/services/accessControlService.js`):
- **Lines 38-66**: `checkRuBAC()` function evaluates rules:
  - **Lines 48-57**: Time-based rules (working hours)
  - **Lines 58-60**: Device-based rules
  - **Lines 61-63**: Threshold-based rules (e.g., failed attempts)
- **Lines 81, 89**: RuBAC check integrated into authorization

**Admin Controller** (`src/controllers/adminController.js`):
- **Lines 16-19**: `rules()` endpoint to create new rules

---

### 1.5 Attribute-Based Access Control (ABAC)

**Requirement:**
- Fine-grained control using attributes (role, department, location, employment status)
- Combine multiple attributes for dynamic access decisions
- Integrate with policy decision points

**Implementation:**

**Database Schema** (`prisma/schema.prisma`):
```prisma
model User {
  attributes Json?  // e.g., { department: "Payroll", location: "Building A" }
}

model Resource {
  attributes Json?  // Resource attributes
}
```

**ABAC Implementation** (`src/services/accessControlService.js`):
- **Lines 68-74**: `checkABAC()` function evaluates user and resource attributes
- **Lines 83, 89**: ABAC check integrated into authorization flow

**Usage Example** (`src/controllers/resourceController.js`):
- **Line 27**: Constraints passed as query parameters for ABAC evaluation

---

## 2. Audit Trails and Logging

### 2.1 User Activity Logging

**Requirement:**
- Log all user activities with username, timestamp, IP address, and action

**Implementation:**

**Database Schema** (`prisma/schema.prisma`):
```prisma
model AuditLog {
  username  String
  action    String    // e.g., "LOGIN", "CREATE_RESOURCE", "PASSWORD_CHANGE"
  ip        String?
  details   Json?     // Additional context
  createdAt DateTime
}
```

**Logging Service** (`src/services/logService.js`):
- **Lines 4-14**: `logAudit()` function creates audit log entries

**Usage Throughout Codebase**:
- `src/services/authService.js`: Lines 115, 182, 245, 280, 323 - Logs registration, login, password changes, email verification
- `src/controllers/resourceController.js`: Lines 10-15 - Logs resource creation
- All critical actions are logged with username, IP, and action details

---

### 2.2 System Events Logging

**Requirement:**
- Log critical system events (startup, shutdown, configuration changes)

**Implementation:**

**Logger Utility** (`src/utils/logger.js`):
- **Lines 11-18**: Winston logger configured for system events
- **Lines 20-25**: `audit()` function logs to both file and encrypted log

**Server** (`src/server.js`):
- **Line 30**: Error logging for system errors

---

### 2.3 Log Encryption

**Requirement:**
- Encrypt stored logs to protect sensitive information

**Implementation:**

**Crypto Utility** (`src/utils/crypto.js`):
- **Lines 15-23**: `encryptLogLine()` function encrypts log entries using AES-256-CBC
- Uses IV (Initialization Vector) for security

**Logger** (`src/utils/logger.js`):
- **Line 24**: Encrypted logs written to `app.log.enc` file

---

### 2.4 Centralized Logging

**Requirement:**
- Aggregate logs in a centralized location

**Implementation:**

**Logger** (`src/utils/logger.js`):
- **Line 6**: Logs directory: `logs/`
- **Line 15**: All logs written to `logs/app.log`
- **Line 24**: Encrypted logs in `logs/app.log.enc`

**Admin Controller** (`src/controllers/adminController.js`):
- **Lines 4-9**: `logs()` endpoint provides centralized access to audit logs

---

### 2.5 Alerting Mechanisms

**Requirement:**
- Implement alerting for critical events or anomalies

**Implementation:**

**Rate Limiter** (`src/middleware/rateLimiter.js`):
- **Lines 3-11**: Rate limiting can detect and prevent brute-force attacks
- Integrated in `src/server.js` line 19

**Account Lockout** (`src/services/authService.js`):
- **Lines 131-133**: Account lockout check
- **Lines 140-144**: Failed login attempts tracked
- **Lines 166-169**: Reset on successful login

---

## 3. Data Backups

**Requirement:**
- Implement routine data backups

**Implementation:**

**Backup Script** (`scripts/backup.js`):
- **Lines 9-185**: Complete backup implementation
- **Lines 22-106**: Exports all database tables (User, Role, Resource, etc.)
- **Lines 108-111**: Saves backup as JSON
- **Lines 114-128**: Backs up log files
- **Lines 131-141**: Creates manifest with metadata
- **Lines 143-161**: Prunes old backups (keeps last 5)

**Package.json** (`package.json`):
- **Line 13**: `npm run backup` command to execute backups

---

## 4. Identification and Authentication

### 4.1 User Registration

**Requirement:**
- Secure registration that collects information
- Email verification or mobile phone verification

**Implementation:**

**Database Schema** (`prisma/schema.prisma`):
```prisma
model User {
  email                     String  @unique
  phone                     String?
  emailVerified             Boolean @default(false)
  emailVerificationToken    String?
  emailVerificationExpires  DateTime?
}
```

**Registration** (`src/services/authService.js`):
- **Lines 38-123**: `register()` function
- **Lines 68-71**: Generates email verification token with 24-hour expiry
- **Lines 255-288**: `verifyEmail()` function for email verification
- **Lines 290-334**: `resendVerificationEmail()` function

**Auth Controller** (`src/controllers/authController.js`):
- **Lines 4-11**: `register()` endpoint
- **Lines 42-50**: `verifyEmail()` endpoint
- **Lines 51-59**: `resendVerification()` endpoint

---

### 4.2 Preventing Fake Accounts (Bot Prevention)

**Requirement:**
- Implement CAPTCHA to prevent fake accounts
- User-friendly CAPTCHA

**Implementation:**

**Database Schema** (`prisma/schema.prisma`):
```prisma
model User {
  captchaPassed Boolean @default(false)
}
```

**CAPTCHA Validation** (`src/services/authService.js`):
- **Lines 15-36**: `validateCaptcha()` function
- **Lines 46-56**: CAPTCHA validation during registration
- **Line 86**: CAPTCHA status stored in user record

---

### 4.3 User Profiles

**Requirement:**
- Features for users to update and manage profiles securely

**Implementation:**

**User Controller** (`src/controllers/userController.js`):
- **Lines 5-11**: `me()` endpoint - Get current user profile with roles
- **Lines 18-34**: `update()` endpoint - Update user profile (users can update own profile, admins can update any)
- **Lines 27-32**: Profile updates are logged in audit trail

**User Routes** (`src/routes/users.js`):
- **Line 5**: `GET /api/users/me` - Get own profile
- **Line 7**: `PUT /api/users/:id` - Update profile

---

### 4.4 Password Authentication

#### 4.4.1 Password Policies

**Requirement:**
- Enforce password policies (minimum length, complexity)
- Provide guidance on creating secure passwords

**Implementation:**

**Password Policy** (`src/services/authService.js`):
- **Lines 10-13**: `PASSWORD_POLICY` object defines:
  - Minimum length: 6 characters
  - Complexity: Must contain lowercase, uppercase, and digit
- **Lines 59-64**: Password validation during registration
- **Lines 225-230**: Password validation during password change

---

#### 4.4.2 Password Hashing

**Requirement:**
- Use best hashing algorithms
- Protect against rainbow table attacks

**Implementation:**

**Password Hashing** (`src/services/authService.js`):
- **Line 66**: Uses `bcrypt` with salt rounds of 12 (strong protection)
- **Line 138**: `bcrypt.compare()` for password verification
- **Line 239**: Secure hashing for password changes

**Package.json**:
- **Line 18**: `bcrypt` dependency (industry-standard hashing)

---

#### 4.4.3 Account Lockout Policy

**Requirement:**
- Prevent brute-force attacks
- Thresholds for unsuccessful login attempts

**Implementation:**

**Database Schema** (`prisma/schema.prisma`):
```prisma
model User {
  failedAttempts Int       @default(0)
  lockedUntil     DateTime?
}
```

**Account Lockout** (`src/services/authService.js`):
- **Lines 131-133**: Checks if account is locked
- **Lines 140-144**: Increments `failedAttempts` on failed login
- **Lines 166-169**: Resets attempts on successful login

---

#### 4.4.4 Secure Password Transmission

**Requirement:**
- Transmit passwords securely over channels

**Implementation:**

**Server Security** (`src/server.js`):
- **Line 16**: `helmet()` middleware adds security headers
- **Line 18**: `cookieParser()` for secure cookie handling

**HTTPS**: Should be configured at deployment level (not in code, but required for production)

---

#### 4.4.5 Password Change

**Requirement:**
- Mechanism to change passwords

**Implementation:**

**Password Change** (`src/services/authService.js`):
- **Lines 210-253**: `changePassword()` function
- **Lines 219-222**: Verifies current password
- **Lines 224-230**: Validates new password against policy
- **Lines 233-236**: Ensures new password is different
- **Lines 238-243**: Updates password hash

**Auth Controller** (`src/controllers/authController.js`):
- **Lines 34-41**: `changePassword()` endpoint

---

### 4.5 Token-Based Authentication

**Requirement:**
- Implement token-based authentication
- Session management

**Implementation:**

**Database Schema** (`prisma/schema.prisma`):
```prisma
model RefreshToken {
  tokenHash String
  user      User
  revoked   Boolean @default(false)
  createdAt DateTime
}
```

**Token Authentication** (`src/services/authService.js`):
- **Lines 170-184**: `login()` returns access and refresh tokens
- **Lines 170-174**: Access token (JWT) with 15-minute expiry
- **Lines 175-181**: Refresh token with 7-day expiry
- **Lines 186-201**: `refresh()` function to get new access tokens
- **Lines 203-208**: `logout()` revokes refresh tokens

**Auth Middleware** (`src/middleware/authMw.js`):
- **Lines 5-33**: Validates JWT tokens on protected routes
- **Lines 14**: Verifies token signature
- **Lines 15-18**: Loads user and roles from database

**Crypto Utility** (`src/utils/crypto.js`):
- **Lines 4-6**: `hashToken()` function hashes refresh tokens for secure storage

---

### 4.6 Multi-Factor Authentication (MFA)

**Requirement:**
- Username/password authentication
- At least one MFA method (OTP, biometrics, or tokens)

**Implementation:**

**Database Schema** (`prisma/schema.prisma`):
```prisma
model User {
  totpSecret String?  // TOTP secret for authenticator apps
}
```

**TOTP Implementation** (`src/services/authService.js`):
- **Lines 73**: Generates TOTP secret during registration
- **Lines 85**: Stores TOTP secret in user record
- **Lines 119**: Returns OTP auth URL for QR code generation
- **Lines 146-165**: TOTP validation during login
- **Lines 154-159**: Uses `speakeasy` library to verify TOTP codes

**Package.json**:
- **Line 27**: `speakeasy` dependency for TOTP/OTP generation

**Auth Controller** (`src/controllers/authController.js`):
- **Lines 12-19**: Login endpoint accepts `totp` parameter

---

## Summary

All major assignment requirements are implemented in the codebase:

✅ **MAC**: Label-based access control in `accessControlService.js`
✅ **DAC**: Permission system in `resourceController.js` and `accessControlService.js`
✅ **RBAC**: Role and capability system in `accessControlService.js` and `roleMw.js`
✅ **RuBAC**: Rule-based access in `accessControlService.js`
✅ **ABAC**: Attribute-based access in `accessControlService.js`
✅ **Audit Logging**: Comprehensive logging in `logService.js` and throughout controllers
✅ **Log Encryption**: AES-256-CBC encryption in `crypto.js` and `logger.js`
✅ **Backups**: Automated backup script in `scripts/backup.js`
✅ **Registration**: Secure registration with email verification in `authService.js`
✅ **CAPTCHA**: Bot prevention in `authService.js`
✅ **Password Policies**: Enforced in `authService.js`
✅ **Password Hashing**: bcrypt with salt rounds 12
✅ **Account Lockout**: Brute-force protection in `authService.js`
✅ **Token Authentication**: JWT with refresh tokens
✅ **MFA**: TOTP/OTP implementation using speakeasy

---

## File Reference Quick Guide

| Requirement | Primary Files |
|------------|---------------|
| MAC | `src/services/accessControlService.js` (lines 9-13), `prisma/schema.prisma` |
| DAC | `src/services/accessControlService.js` (lines 15-24), `src/controllers/resourceController.js` |
| RBAC | `src/services/accessControlService.js` (lines 26-36), `src/middleware/roleMw.js` |
| RuBAC | `src/services/accessControlService.js` (lines 38-66) |
| ABAC | `src/services/accessControlService.js` (lines 68-74) |
| Audit Logging | `src/services/logService.js`, `src/utils/logger.js` |
| Log Encryption | `src/utils/crypto.js` (lines 15-23), `src/utils/logger.js` (line 24) |
| Backups | `scripts/backup.js` |
| Registration | `src/services/authService.js` (lines 38-123) |
| CAPTCHA | `src/services/authService.js` (lines 15-36, 46-56) |
| Password Auth | `src/services/authService.js` (lines 10-13, 59-64, 66, 210-253) |
| Token Auth | `src/services/authService.js` (lines 170-208), `src/middleware/authMw.js` |
| MFA | `src/services/authService.js` (lines 73, 85, 146-165) |

