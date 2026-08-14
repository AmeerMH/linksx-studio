// "/analytics" — per-page view analytics for the signed-in user (protected).
// Combines MongoDB `views` with any pending (not-yet-flushed) Redis counts so
// the numbers reflect very recent traffic too. Degrades gracefully if the DB
// is down.
import { auth } from "@/auth";
import connectDB from "@/lib/mongodb";
import Page from "@/models/Page";
import { getPendingViews } from "@/lib/viewCounter";
import AnalyticsScreen from "@/components/screens/AnalyticsScreen";

export const metadata = { title: "Analytics · linksx Studio" };
export const dynamic = "force-dynamic";

export default async function AnalyticsPage() {
  const session = await auth();
  const user = { name: session?.user?.name || "Your workspace", email: session?.user?.email || "" };

  let pages = [];
  let error = null;
  try {
    if (session?.user?.id) {
      await connectDB();
      const docs = await Page.find({ ownerId: session.user.id }).sort({ views: -1 }).lean();
      // fold in pending (buffered) views from Redis for a live-ish total
      const pending = await Promise.all(docs.map((p) => getPendingViews(p.slug)));
      pages = docs.map((p, i) => ({
        id: String(p._id),
        slug: p.slug,
        title: p.title,
        status: p.status,
        views: (p.views || 0) + (pending[i] || 0),
        updatedAt: p.updatedAt ? new Date(p.updatedAt).getTime() : null,
      }));
    }
  } catch (err) {
    error = err.message;
  }

  const recent = [...pages].sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0)).slice(0, 3);

  return (
    <div className="bx-route">
      <AnalyticsScreen user={user} pages={pages} recent={recent} error={error} />
    </div>
  );
}
