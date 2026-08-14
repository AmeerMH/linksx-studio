// "/p/[slug]" — the hosted, published page. Fetches the page document by slug
// (Redis-cached) and renders its stored node tree, recording a view on every
// visit. Drafts and unknown slugs 404 — only live pages are public.
import { after } from "next/server";
import { notFound } from "next/navigation";
import PageRenderer from "@/components/published/PageRenderer";
import { getPublishedPage } from "@/lib/pageStore";
import { recordView } from "@/lib/viewCounter";

// Dynamic: a view is counted on each request, so the route is never statically
// cached. (The page *content* is still served from the Redis read-cache.)
export const dynamic = "force-dynamic";

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const page = await getPublishedPage(slug);
  if (!page || page.status !== "live") return { title: "Page not found · linksx" };
  return { title: `${page.title} · linksx`, description: "Built with linksx Studio." };
}

export default async function PublishedPage({ params }) {
  const { slug } = await params;
  const page = await getPublishedPage(slug);
  if (!page || page.status !== "live") notFound();

  // Count the view AFTER the response flushes — render never waits on Redis.
  // recordView is best-effort (swallows its own errors).
  after(() => recordView(slug));

  return (
    <div className="bx-route--scroll">
      <PageRenderer page={page} />
    </div>
  );
}
