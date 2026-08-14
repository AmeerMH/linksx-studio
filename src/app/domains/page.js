// "/domains" — the public URLs a creator's pages live on (protected).
import { auth } from "@/auth";
import connectDB from "@/lib/mongodb";
import Page from "@/models/Page";
import DomainsScreen from "@/components/screens/DomainsScreen";

export const metadata = { title: "Domains · linksx Studio" };
export const dynamic = "force-dynamic";

export default async function DomainsPage() {
  const session = await auth();
  const user = { name: session?.user?.name || "Your workspace", email: session?.user?.email || "" };

  let pages = [];
  try {
    if (session?.user?.id) {
      await connectDB();
      const docs = await Page.find({ ownerId: session.user.id }).sort({ updatedAt: -1 }).select("slug title status updatedAt").lean();
      pages = docs.map((p) => ({ id: String(p._id), slug: p.slug, title: p.title, status: p.status }));
    }
  } catch {
    /* DB down → empty */
  }

  const recent = pages.slice(0, 3);
  const live = pages.filter((p) => p.status === "live");

  return (
    <div className="bx-route">
      <DomainsScreen user={user} recent={recent} live={live} />
    </div>
  );
}
