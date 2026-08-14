// seed.mjs — populate MongoDB with the sample pages from the design's dashboard.
// Run with: npm run seed   (reads MONGODB_URI from .env.local)
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import Page from "../src/models/Page.js";
import User from "../src/models/User.js";
import { STARTER_DOC } from "../src/components/editor/nodes.js";

// --- tiny .env loader (no dotenv dependency) ---
const __dirname = dirname(fileURLToPath(import.meta.url));
for (const file of [".env.local", ".env"]) {
  try {
    const text = readFileSync(join(__dirname, "..", file), "utf8");
    for (const line of text.split("\n")) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/i);
      if (m && !process.env[m[1]]) {
        process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
      }
    }
  } catch {
    /* file not present — fine */
  }
}

const MONGODB_URI =
  process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/linksx-studio";

const DAY = 86_400_000;
const HOUR = 3_600_000;

// `agoMs` → how long ago the page was "edited"; drives updatedAt so the dashboard
// shows realistic, varied relative times and sorts most-recently-edited first.
const SAMPLE_PAGES = [
  { slug: "spring-launch", title: "Spring launch", status: "live",  views: 24100, agoMs: 2 * DAY },
  { slug: "amelia",        title: "amelia.fm",     status: "live",  views: 8700,  agoMs: 5 * DAY },
  { slug: "notes",         title: "field-notes",   status: "draft", views: 0,     agoMs: 1 * HOUR },
  { slug: "studio",        title: "studio-2026",   status: "live",  views: 3200,  agoMs: 7 * DAY },
  { slug: "merch",         title: "merch-drop",    status: "draft", views: 0,     agoMs: 21 * DAY },
];

async function main() {
  console.log(`Connecting to ${MONGODB_URI} …`);
  await mongoose.connect(MONGODB_URI, { bufferCommands: false });

  // demo account first — its id owns the sample pages (the dashboard lists pages
  // by ownerId, so without this the demo user would see an empty dashboard).
  const passwordHash = await bcrypt.hash("linksx123", 10);
  const user = await User.findOneAndUpdate(
    { email: "amelia@ross.fm" },
    { $set: { name: "Amelia Ross", email: "amelia@ross.fm", passwordHash } },
    { upsert: true, returnDocument: "after" }
  );
  const ownerId = user._id.toString();
  console.log("  ✓ demo user  amelia@ross.fm / linksx123");

  const now = Date.now();
  for (const p of SAMPLE_PAGES) {
    const { agoMs, ...fields } = p;
    const ts = new Date(now - agoMs);
    await Page.updateOne(
      { slug: p.slug },
      // live pages get the starter node tree so their public /p/<slug> renders real
      // content; drafts stay empty (they 404 publicly until published anyway).
      { $set: { ...fields, ownerId, updatedAt: ts, nodes: p.status === "live" ? STARTER_DOC : [] }, $setOnInsert: { createdAt: ts } },
      { upsert: true, timestamps: false } // keep our explicit updatedAt, don't auto-bump
    );
    console.log(`  ✓ upserted ${p.slug}`);
  }

  const count = await Page.countDocuments({ ownerId });
  console.log(`Done. ${count} page(s) owned by ${user.email}.`);
  await mongoose.disconnect();
}

main().catch((err) => {
  console.error("Seed failed:", err.message);
  process.exit(1);
});
