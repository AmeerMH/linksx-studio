// "/editor" — the drag-and-drop canvas builder (centerpiece).
// Page-aware: "/editor?slug=<slug>" loads that page's stored node tree for
// editing (only if the signed-in user owns it); "/editor" with no slug opens a
// fresh blank page. The route is protected by proxy.js.
import { auth } from "@/auth";
import connectDB from "@/lib/mongodb";
import Page from "@/models/Page";
import EditorScreen from "@/components/editor/EditorScreen";

export const metadata = { title: "Editor · linksx Studio" };
export const dynamic = "force-dynamic";

export default async function EditorPage({ searchParams }) {
  const sp = (await searchParams) || {};
  const slug = typeof sp.slug === "string" ? sp.slug : null;

  // Load the requested page only when the signed-in user owns it. Anything else
  // (no slug, not found, not owned, DB down) → start a fresh blank page.
  let initial = null;
  if (slug) {
    try {
      const session = await auth();
      if (session?.user?.id) {
        await connectDB();
        const doc = await Page.findOne({ slug, ownerId: session.user.id }).lean();
        if (doc) {
          initial = {
            slug: doc.slug,
            title: doc.title || "",
            status: doc.status || "draft",
            theme: doc.theme || "dark",
            // round-trip through JSON so only plain serializable data crosses to
            // the client component (the node tree is pure JSON already)
            nodes: Array.isArray(doc.nodes) ? JSON.parse(JSON.stringify(doc.nodes)) : [],
          };
        }
      }
    } catch {
      /* DB unavailable / bad data → fall back to a blank editor */
    }
  }

  return (
    <div className="bx-route">
      <EditorScreen initial={initial} />
    </div>
  );
}
