const rateLimit = require('express-rate-limit');

function rateLimiter(options = {}) {
  return rateLimit({
    windowMs: options.windowMs || 15 * 60 * 1000,
    max: options.max || 200,
    standardHeaders: true,
    legacyHeaders: false,
    skipSuccessfulRequests: false
  });
}

module.exports = { rateLimiter };

