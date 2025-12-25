const crypto = require('crypto');
const config = require('../config');

function hashToken(raw) {
  return crypto.createHash('sha256').update(raw).digest('hex');
}

function verifyHmac(payload, signature) {
  const hmac = crypto.createHmac('sha256', config.deviceHmacSecret);
  hmac.update(JSON.stringify(payload));
  const expected = hmac.digest('hex');
  return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature || '', 'hex'));
}

function encryptLogLine(line) {
  if (!config.logEncryptionKey) return line;
  const key = Buffer.from(config.logEncryptionKey, 'hex');
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv('aes-256-cbc', key, iv);
  let enc = cipher.update(line, 'utf8', 'hex');
  enc += cipher.final('hex');
  return `${iv.toString('hex')}:${enc}`;
}

module.exports = { hashToken, verifyHmac, encryptLogLine };

