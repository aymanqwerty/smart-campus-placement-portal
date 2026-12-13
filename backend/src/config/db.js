const mongoose = require('mongoose');

// Cache the connection on the global object so that serverless functions
// (Vercel) reuse one connection across requests instead of opening a new one each time.
const cached = global._mongooseCache || (global._mongooseCache = { conn: null, promise: null });

async function connectDB() {
  if (cached.conn) return cached.conn;

  if (!cached.promise) {
    const uri = process.env.MONGODB_URI;
    if (!uri) throw new Error('MONGODB_URI is not set. Add it to your .env file.');
    cached.promise = mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
  }

  try {
    cached.conn = await cached.promise;
  } catch (err) {
    cached.promise = null;
    throw err;
  }
  return cached.conn;
}

module.exports = connectDB;
