"use server";
// editor/actions.js — server actions for the editor.
// These persist the in-editor node tree to MongoDB under the signed-in user.
//   • publishPage  → saves AND makes the page live at /p/<slug> (public to anyone)
//   • saveEdits    → saves without changing the publish state (a brand-new page
//                    starts as a draft; an already-live page stays live)
// Both are page-aware: an existing page is updated in place under its own slug,
// so a user can keep many distinct pages and re-edit any of them.
import { auth } from "@/auth";
import connectDB from "@/lib/mongodb";
import Page from "@/models/Page";
import { savePage } from "@/lib/pageStore";

// title/raw slug → a url-safe slug
function slugify(s) {
  return (
    String(s || "")
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || "page"
  );
}

// Keep slugs globally unique (the schema enforces it). If someone else already
// holds `base`, suffix it (base-2, base-3…); the owner keeps re-publishing to
// their own slug.
async function uniqueSlug(base, ownerId) {
  await connectDB();
  let slug = base;
  for (let i = 2; i < 1000; i++) {
    const existing = await Page.findOne({ slug }).select("ownerId").lean();
    if (!existing || String(existing.ownerId) === String(ownerId)) return slug;
    slug = `${base}-${i}`;
  }
  return `${base}-${Date.now()}`;
}

const isDupKey = (e) => !!e && (e.code === 11000 || /E11000/.test(String(e.message || "")));

// Shared persistence path. `status` is "live" | "draft" | undefined:
//   undefined → don't touch the status field (preserve it on update; the schema
//   default "draft" applies on insert) — that's how "Save" keeps a live page live.
async function persistPage(payload, status) {
  const session = await auth();
  const ownerId = session?.user?.id; // Mongo user _id string (matches dashboard)
  if (!ownerId) return { ok: false, error: "You must be signed in to save." };

  const { slug: existingSlug, title, theme, accent, nodes } = payload || {};
  const finalTitle = (title && String(title).trim()) || "Untitled page";

  const fields = {
    title: finalTitle,
    nodes: Array.isArray(nodes) ? nodes : [],
    ownerId,
    // theme/accent are only written when the caller sends them, so saving never
    // clobbers a page's stored theme with a default.
    ...(theme === "light" || theme === "dark" ? { theme } : {}),
    ...(Array.isArray(accent) ? { accent } : {}),
    ...(status ? { status } : {}),
  };

  // Editing an existing page this user owns → update it in place under its own
  // slug (stable across title edits), so we don't mint a duplicate.
  if (existingSlug) {
    try {
      await connectDB();
      const owned = await Page.findOne({ slug: existingSlug, ownerId }).select("_id").lean();
      if (owned) {
        const page = await savePage(existingSlug, fields);
        return { ok: true, slug: page.slug, url: `/p/${page.slug}`, status: page.status };
      }
    } catch (err) {
      return { ok: false, error: "Couldn't save — please try again." };
    }
    // not owned (or vanished) → fall through and mint a fresh slug from the title
  }

  // New page: claim a slug under this owner. If a concurrent publisher grabbed the
  // same slug between the check and the write, the owner-scoped upsert hits the
  // unique index (dup-key); recompute a fresh suffix and retry. This closes the
  // check-then-write (TOCTOU) race without a cross-document transaction.
  const base = slugify(existingSlug || finalTitle);
  for (let attempt = 0; attempt < 5; attempt++) {
    const slug = await uniqueSlug(base, ownerId);
    try {
      const page = await savePage(slug, fields);
      return { ok: true, slug: page.slug, url: `/p/${page.slug}`, status: page.status };
    } catch (err) {
      if (isDupKey(err)) continue; // someone took the slug first → try a new one
      return { ok: false, error: "Couldn't save — please try again." };
    }
  }
  return { ok: false, error: "Couldn't save — please try again." };
}

// Save + make public (status "live"); the page is reachable at /p/<slug>.
export async function publishPage(payload) {
  return persistPage(payload, "live");
}

// Save the current edits without changing publish state (new pages land as drafts).
export async function saveEdits(payload) {
  return persistPage(payload, undefined);
}
