const os = require('os');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

let mongo;

async function connect() {
  mongo = await MongoMemoryServer.create();
  // runtimeAdapters: Jest can't load the driver's optional dynamic import for
  // OS details, which otherwise leaves the handshake metadata empty.
  await mongoose.connect(mongo.getUri(), { serverSelectionTimeoutMS: 10000, runtimeAdapters: { os } });
  await mongoose.syncIndexes();
}

async function clear() {
  const { collections } = mongoose.connection;
  await Promise.all(Object.values(collections).map((c) => c.deleteMany({})));
}

async function disconnect() {
  await mongoose.disconnect();
  if (mongo) await mongo.stop();
}

module.exports = { connect, clear, disconnect };
