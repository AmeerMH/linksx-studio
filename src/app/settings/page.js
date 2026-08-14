// "/settings" — account + workspace settings (protected).
// Reads the user's current name from MongoDB (not the session JWT, which only
// refreshes on next sign-in) plus their page counts for the workspace panel.
import { auth } from "@/auth";
import connectDB from "@/lib/mongodb";
import Page from "@/models/Page";
import User from "@/models/User";
import SettingsScreen from "@/components/screens/SettingsScreen";

export const metadata = { title: "Settings · linksx Studio" };
export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const session = await auth();
  let user = { name: session?.user?.name || "Your workspace", email: session?.user?.email || "" };
  let pageCount = 0;
  let liveCount = 0;
  let recent = [];

  try {
    if (session?.user?.id) {
      await connectDB();
      const [doc, pages] = await Promise.all([
        User.findById(session.user.id).lean(),
        Page.find({ ownerId: session.user.id }).sort({ updatedAt: -1 }).select("slug title status").lean(),
      ]);
      if (doc) user = { name: doc.name || user.name, email: doc.email || user.email };
      pageCount = pages.length;
      liveCount = pages.filter((p) => p.status === "live").length;
      recent = pages.slice(0, 3).map((p) => ({ id: String(p._id), slug: p.slug, title: p.title, status: p.status }));
    }
  } catch {
    /* DB down → show session-derived defaults */
  }

  return (
    <div className="bx-route">
      <SettingsScreen user={user} recent={recent} pageCount={pageCount} liveCount={liveCount} />
    </div>
  );
}
