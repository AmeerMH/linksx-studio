// redis.js — cached ioredis client, shared by the view-counter + page cache.
// Mirrors the Mongoose helper: one client per process, cached on the global
// object so dev hot-reload / module re-eval doesn't open a new connection.
//
// Returns null when REDIS_URL is unset so every caller can degrade gracefully —
// view counting and page caching are best-effort; the app still renders pages
// straight from MongoDB if Redis is missing or down.
import Redis from "ioredis";

const REDIS_URL = process.env.REDIS_URL;

let cached = global._redis;
if (!cached) cached = global._redis = { client: null };

export function getRedis() {
  if (cached.client) return cached.client;
  if (!REDIS_URL) return null;

  const client = new Redis(REDIS_URL, {
    // fail fast instead of queueing forever when Redis is unreachable —
    // callers catch the rejection and fall back to MongoDB.
    maxRetriesPerRequest: 2,
    enableOfflineQueue: false,
    connectTimeout: 5000,
    retryStrategy: (times) => Math.min(times * 200, 2000),
  });
  // Without an 'error' listener ioredis would throw an unhandled error event on
  // transient connection drops and crash the process. Swallow it here; the
  // commands that need the connection reject and their callers handle it.
  client.on("error", () => {});

  cached.client = client;
  return client;
}

export default getRedis;
