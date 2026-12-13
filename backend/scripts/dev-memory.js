// Runs the API with a temporary in-memory MongoDB, filled with demo data.
// Useful for a quick demo when you have no MongoDB installed and no Atlas account.
// Data is lost when the server stops.
require('dotenv').config({ quiet: true });
const { MongoMemoryServer } = require('mongodb-memory-server');
const mongoose = require('mongoose');

(async () => {
  console.log('Starting in-memory MongoDB (first run downloads MongoDB, please wait)...');
  const mongo = await MongoMemoryServer.create();
  process.env.MONGODB_URI = mongo.getUri('placement');
  process.env.JWT_SECRET = process.env.JWT_SECRET || 'dev-only-secret-change-me';

  const connectDB = require('../src/config/db');
  const { seedDatabase } = require('../src/seed');
  await connectDB();
  await seedDatabase();

  const app = require('../src/app');
  const PORT = process.env.PORT || 5000;
  app.listen(PORT, () => console.log(`Smart Placement API (memory mode) running on http://localhost:${PORT}`));

  const shutdown = async () => {
    await mongoose.disconnect();
    await mongo.stop();
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
