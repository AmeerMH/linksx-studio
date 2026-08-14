// pageStore.js — published-page reads/writes with a Redis read-cache in front
// of MongoDB. A public page is read far more than it's written, by anyone on the
// net, so we cache the serialized document in Redis and keep MongoDB off the hot
// path. Publishing writes the fresh doc through the cache.
import { cache } from "react";
import getRedis from "./redis";
import connectDB from "./mongodb";
import Page from "@/models/Page";

const KEY = (slug) => `page:${slug}`;
const TTL = 60; // seconds

// Compare-and-set on updatedAt: only overwrite the cached doc when ours is at
// least as new. This closes the cache-aside stale-set race — a reader that
// loaded a pre-publish doc and writes it back AFTER publish updated the cache
// can't win, because its updatedAt is older. Across pods, newest snapshot wins.
// (Lua runs atomically inside Redis, so the GET+SET can't interleave.)
const CAS_SET = `
local cur = redis.call('GET', KEYS[1])
if cur then
  local ok, obj = pcall(cjson.decode, cur)
  if ok and obj and tonumber(obj.updatedAt) and tonumber(ARGV[2]) and tonumber(obj.updatedAt) > tonumber(ARGV[2]) then
    return 0
  end
end
redis.call('SET', KEYS[1], ARGV[1], 'EX', tonumber(ARGV[3]))
return 1`;

async function cachePut(slug, page) {
  const redis = getRedis();
  if (!redis) return;
  try {
    await redis.eval(CAS_SET, 1, KEY(slug), JSON.stringify(page), String(page.updatedAt || 0), String(TTL));
  } catch {
    /* best-effort */
  }
}

// Read a page by slug, Redis-first. React `cache()` dedupes within one request
// (the route handler and generateMetadata both call it); Redis caches across
// requests. Returns null when missing or the DB is unreachable.
export const getPublishedPage = cache(async (slug) => {
  if (!slug) return null;
  const redis = getRedis();

  if (redis) {
    try {
      const hit = await redis.get(KEY(slug));
      if (hit) return JSON.parse(hit);
    } catch {
      /* cache miss / Redis down / bad JSON → fall through to MongoDB */
    }
  }

  let doc = null;
  try {
    await connectDB();
    doc = await Page.findOne({ slug }).lean();
  } catch {
    return null; // DB unavailable → nothing to render
  }
  if (!doc) return null;

  const page = serialize(doc);
  await cachePut(slug, page); // CAS-guarded so a stale snapshot can't overwrite a newer one
  return page;
});

// Create or update the page for `slug` UNDER its owner, then write the fresh doc
// through the cache. The {slug, ownerId} filter makes this safe across concurrent
// publishers: you can only update your own (or a brand-new) slug. An attempt to
// upsert a slug another user owns fails the filter, hits the unique index, and
// throws (code 11000) — which publishPage turns into a fresh-slug retry.
// `fields.ownerId` is REQUIRED (the caller must have authorized it).
export async function savePage(slug, fields) {
  await connectDB();
  const { ownerId, ...rest } = fields;
  const doc = await Page.findOneAndUpdate(
    { slug, ownerId },
    { $set: { ...rest, slug } }, // ownerId comes from the filter equality on insert
    { upsert: true, new: true, setDefaultsOnInsert: true }
  ).lean();
  const page = serialize(doc);
  await cachePut(slug, page);
  return page;
}

export async function invalidatePage(slug) {
  const redis = getRedis();
  if (!redis) return;
  try { await redis.del(KEY(slug)); } catch {}
}

// Mongo doc → plain JSON, safe to cache and to hand to the renderer
// (ObjectId/Date → strings/numbers, never undefined-laden Mongoose internals).
function serialize(doc) {
  return {
    id: String(doc._id),
    slug: doc.slug,
    title: doc.title || doc.slug,
    status: doc.status || "draft",
    theme: doc.theme || "dark",
    accent: Array.isArray(doc.accent) ? doc.accent : [],
    nodes: Array.isArray(doc.nodes) ? doc.nodes : [],
    ads: Array.isArray(doc.ads) ? doc.ads : [],
    ownerId: doc.ownerId ? String(doc.ownerId) : null,
    views: doc.views || 0,
    updatedAt: doc.updatedAt ? +new Date(doc.updatedAt) : null,
    createdAt: doc.createdAt ? +new Date(doc.createdAt) : null,
  };
}
