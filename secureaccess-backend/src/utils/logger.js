const { createLogger, transports, format } = require('winston');
const fs = require('fs');
const path = require('path');
const { encryptLogLine } = require('./crypto');

const logDir = path.join(process.cwd(), 'logs');
if (!fs.existsSync(logDir)) {
  fs.mkdirSync(logDir);
}

const logger = createLogger({
  level: 'info',
  format: format.combine(format.timestamp(), format.errors({ stack: true }), format.json()),
  transports: [
    new transports.File({ filename: path.join(logDir, 'app.log') }),
    new transports.Console({ format: format.simple() })
  ]
});

function audit(username, ip, action, details = {}) {
  const entry = { username, ip, action, details, ts: new Date().toISOString() };
  logger.info(entry);
  const encLine = encryptLogLine(JSON.stringify(entry));
  fs.appendFileSync(path.join(logDir, 'app.log.enc'), `${encLine}\n`);
}

module.exports = { logger, audit };

