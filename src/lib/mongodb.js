// mongodb.js — cached Mongoose connection.
// Next.js dev re-runs modules on every change; caching the connection on the
// global object avoids opening a new pool on each hot reload.
import mongoose from "mongoose";

const MONGODB_URI = process.env.MONGODB_URI;

let cached = global._mongoose;
if (!cached) {
  cached = global._mongoose = { conn: null, promise: null };
}

export async function connectDB() {
  if (!MONGODB_URI) {
    throw new Error(
      "MONGODB_URI is not set. Copy .env.example to .env.local and set your MongoDB connection string."
    );
  }

  // Reuse only a fully-live connection (readyState 1 = connected).
  if (cached.conn && mongoose.connection.readyState === 1) return cached.conn;

  // The pool dropped (e.g. MongoDB restarted) → discard the stale handle AND the
  // resolved-but-dead promise so we actually reconnect instead of handing back a
  // connection that can no longer run commands.
  if (mongoose.connection.readyState === 0) {
    cached.conn = null;
    cached.promise = null;
  }

  if (!cached.promise) {
    cached.promise = mongoose
      .connect(MONGODB_URI, { bufferCommands: false })
      .then((m) => m)
      // Never cache a failed attempt: clear the promise so the NEXT call retries.
      // Without this a single transient outage wedges every later request forever.
      .catch((err) => {
        cached.promise = null;
        throw err;
      });
  }

  try {
    cached.conn = await cached.promise;
  } catch (err) {
    cached.conn = null;
    throw err;
  }
  return cached.conn;
}

export default connectDB;
