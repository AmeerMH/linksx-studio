"use server";
// settings/actions.js — account settings server actions.
// updateProfile changes the signed-in user's display name in MongoDB. (The name
// in the session JWT only refreshes on the next sign-in, so the settings page
// reads the name straight from the DB to show the saved value immediately.)
import { auth } from "@/auth";
import { revalidatePath } from "next/cache";
import connectDB from "@/lib/mongodb";
import User from "@/models/User";

export async function updateProfile(formData) {
  const session = await auth();
  const id = session?.user?.id;
  if (!id) return;
  const name = String(formData.get("name") || "").trim().slice(0, 80);
  if (!name) return;
  try {
    await connectDB();
    await User.updateOne({ _id: id }, { $set: { name } });
    revalidatePath("/settings");
  } catch {
    /* best-effort */
  }
}
