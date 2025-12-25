require('./config');
const http = require('http');
const { createServer } = require('./server');
const config = require('./config');
const prisma = require('./prismaClient');

const app = createServer();
const server = http.createServer(app);

server.listen(config.port, () => {
  console.log(`SecureAccess API listening on port ${config.port}`);
});

process.on('SIGINT', async () => {
  await prisma.$disconnect();
  process.exit(0);
});

