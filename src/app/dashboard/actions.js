"use server";
// dashboard/actions.js — page-management server actions for the dashboard.
// deletePage removes one of the signed-in user's pages (and drops its public
// URL + Redis cache). Ownership is enforced by scoping every query to the
// session user, so you can only ever delete your own pages.
import { auth } from "@/auth";
import { revalidatePath } from "next/cache";
import connectDB from "@/lib/mongodb";
import Page from "@/models/Page";
import { invalidatePage } from "@/lib/pageStore";

export async function deletePage(slug) {
  const session = await auth();
  const ownerId = session?.user?.id;
  if (!ownerId || !slug) return { ok: false, error: "Not allowed." };
  try {
    await connectDB();
    const res = await Page.deleteOne({ slug: String(slug), ownerId });
    await invalidatePage(String(slug)); // drop the published-page read-cache
    revalidatePath("/dashboard");
    return { ok: res.deletedCount > 0 };
  } catch {
    return { ok: false, error: "Couldn't delete — please try again." };
  }
}
