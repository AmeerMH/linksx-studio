// viewCounter.js — Redis-backed page-view counter (the "cache layer").
//
// Why a cache layer: a published page can be hit constantly by anyone on the
// net. Writing to MongoDB on every single view doesn't scale and isn't safe
// across multiple pods. Instead each view is an atomic INCR in Redis (shared by
// all pods), and a periodic flusher drains the buffered counts into MongoDB in
// one $inc per page.
//
// Multi-pod safety: a flush claims a slug's pending count with GETDEL inside a
// Lua script (which also tidies the dirty-set). Redis is single-threaded, so if
// several pods flush at once each GETDEL returns a *disjoint* chunk — no double
// counting, and an INCR that lands mid-flush is simply counted next round.
import getRedis from "./redis";
import connectDB from "./mongodb";
import Page from "@/models/Page";

const PENDING = (slug) => `views:pending:${slug}`;
const DIRTY = "views:dirty"; // set of slugs that have un-flushed views
const FLUSH_MS = 10_000;

// Record one page view. Best-effort: never throws into the request path.
export async function recordView(slug) {
  const redis = getRedis();
  if (!redis || !slug) return;
  try {
    await redis.multi().incr(PENDING(slug)).sadd(DIRTY, slug).exec();
    ensureFlusher();
  } catch {
    /* Redis unavailable — drop this view rather than break the page */
  }
}

// Pending (not-yet-flushed) views for a slug — lets callers show a live-ish
// total of MongoDB `views` + pending without waiting for the next flush.
export async function getPendingViews(slug) {
  const redis = getRedis();
  if (!redis || !slug) return 0;
  try {
    const v = await redis.get(PENDING(slug));
    return v ? parseInt(v, 10) || 0 : 0;
  } catch {
    return 0;
  }
}

// Atomically claim a slug's pending count and tidy the dirty-set:
//   KEYS[1]=pending  KEYS[2]=dirty  ARGV[1]=slug
// If there's a pending value we GETDEL (claim) it and leave the slug in the set
// (a later empty round removes it); if there's nothing, we SREM the slug. Being
// a single atomic script, no INCR/SADD can interleave — so claims never overlap.
const CLAIM = `
local v = redis.call('GETDEL', KEYS[1])
if not v then
  redis.call('SREM', KEYS[2], ARGV[1])
  return 0
end
return v`;

// Drain all buffered view counts into MongoDB. Safe to run on every pod.
export async function flushViews() {
  const redis = getRedis();
  if (!redis) return;

  let slugs;
  try {
    slugs = await redis.smembers(DIRTY);
  } catch {
    return;
  }
  if (!slugs || slugs.length === 0) return;

  let connected = false;
  for (const slug of slugs) {
    let delta = 0;
    try {
      delta = Number(await redis.eval(CLAIM, 2, PENDING(slug), DIRTY, slug)) || 0;
    } catch {
      continue;
    }
    if (delta <= 0) continue;
    try {
      if (!connected) { await connectDB(); connected = true; }
      await Page.updateOne({ slug }, { $inc: { views: delta } });
    } catch {
      // Mongo write failed — return the claimed count so we retry next flush.
      try { await redis.incrby(PENDING(slug), delta); await redis.sadd(DIRTY, slug); } catch {}
    }
  }
}

// Start the per-process flush loop exactly once. Guarded on the global object so
// dev hot-reload doesn't stack timers. unref()'d so it never holds a process up.
function ensureFlusher() {
  if (global._viewFlusher) return;
  const timer = setInterval(() => { flushViews().catch(() => {}); }, FLUSH_MS);
  if (typeof timer.unref === "function") timer.unref();
  global._viewFlusher = timer;
}
