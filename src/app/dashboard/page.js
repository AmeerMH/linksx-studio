// "/dashboard" — your pages (protected by middleware).
// Loads the signed-in user's own pages from MongoDB and computes their stats,
// then hands display-ready data to DashboardScreen. Degrades gracefully when
// the DB is unavailable (the screen shows a hint instead of crashing).
import { auth } from "@/auth";
import connectDB from "@/lib/mongodb";
import Page from "@/models/Page";
import DashboardScreen from "@/components/screens/DashboardScreen";

export const metadata = { title: "Your pages · linksx Studio" };
export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const session = await auth();
  const user = {
    name: session?.user?.name || "Your workspace",
    email: session?.user?.email || "",
  };

  let pages = [];
  let error = null;
  try {
    if (session?.user?.id) {
      await connectDB();
      const docs = await Page.find({ ownerId: session.user.id })
        .sort({ updatedAt: -1 })
        .lean();
      // shape mongoose docs → plain props the view needs (stringify the id)
      pages = docs.map((p) => ({
        id: String(p._id),
        slug: p.slug,
        title: p.title,
        status: p.status,
        views: p.views || 0,
        updatedAt: p.updatedAt ? new Date(p.updatedAt).getTime() : null,
      }));
    }
  } catch (err) {
    error = err.message;
  }

  const live = pages.filter((p) => p.status === "live").length;
  const stats = {
    totalViews: pages.reduce((sum, p) => sum + (p.views || 0), 0),
    total: pages.length,
    live,
    drafts: pages.length - live,
  };

  return (
    <div className="bx-route">
      <DashboardScreen user={user} pages={pages} stats={stats} error={error} />
    </div>
  );
}
