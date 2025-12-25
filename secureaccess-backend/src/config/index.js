const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const required = ['DATABASE_URL', 'JWT_SECRET', 'REFRESH_SECRET'];
const missing = required.filter((key) => !process.env[key]);
if (missing.length) {
  console.warn(`[config] Missing env vars: ${missing.join(', ')}`);
}

module.exports = {
  port: Number(process.env.PORT || 4000),
  jwtSecret: process.env.JWT_SECRET || 'change_me',
  refreshSecret: process.env.REFRESH_SECRET || 'change_me_refresh',
  logEncryptionKey: process.env.LOG_ENCRYPTION_KEY,
  rateLimit: {
    windowMs: Number(process.env.RATE_LIMIT_WINDOW || 15 * 60 * 1000),
    max: Number(process.env.RATE_LIMIT_MAX || 200)
  },
  deviceHmacSecret: process.env.DEVICE_HMAC_SECRET || 'device_secret_key',
  captchaSecret: process.env.CAPTCHA_SECRET || '',
  baseUrl: process.env.BASE_URL || 'http://localhost:5000'
};

