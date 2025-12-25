const express = require('express');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const cors = require('cors');
const { rateLimiter } = require('./middleware/rateLimiter');
const authMw = require('./middleware/authMw');
const config = require('./config');
const { logger } = require('./utils/logger');
const adminRoutes = require('./routes/admin');
const authRoutes = require('./routes/auth');
const deviceRoutes = require('./routes/devices');
const resourceRoutes = require('./routes/resources');
const userRoutes = require('./routes/users');
const accessTestRoutes = require('./routes/accessTest');

function createServer() {
  const app = express();
  
  // CORS configuration
  app.use(cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
  }));
  
  // Log CORS origin for debugging
  console.log('CORS enabled for origin:', process.env.FRONTEND_URL || 'http://localhost:5173');
  
  app.use(helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' }
  }));
  app.use(express.json());
  app.use(cookieParser());
  app.use(rateLimiter(config.rateLimit));

  app.get('/health', (_, res) => res.json({ ok: true, ts: Date.now() }));

  app.use('/api/auth', authRoutes);
  app.use('/api/users', authMw, userRoutes);
  app.use('/api/resources', authMw, resourceRoutes);
  app.use('/api/devices', deviceRoutes);
  app.use('/api/admin', authMw, adminRoutes);
  app.use('/api/access-test', accessTestRoutes);

  app.use((err, req, res, _next) => {
    logger.error({ msg: err.message, stack: err.stack });
    res.status(err.status || 500).json({ error: err.message || 'Server error' });
  });

  return app;
}

module.exports = { createServer };

