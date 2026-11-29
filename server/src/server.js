const http = require('http');
const mongoose = require('mongoose');
const env = require('./config/env');
const { createApp } = require('./app');
const { initSocket } = require('./socket');

async function start() {
  await mongoose.connect(env.mongoUri);
  await mongoose.syncIndexes();

  const server = http.createServer(createApp());
  const io = initSocket(server);

  server.listen(env.port, () => {
    console.log(`Relay API listening on port ${env.port}`); // eslint-disable-line no-console
  });

  const shutdown = async () => {
    io.close();
    server.close();
    await mongoose.disconnect();
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

start().catch((err) => {
  console.error('Failed to start server:', err); // eslint-disable-line no-console
  process.exit(1);
});
