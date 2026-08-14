"use server";
// Server actions for the login form — the reliable Auth.js v5 way to sign in
// with the Credentials provider (no client-side signIn needed).
import { redirect } from "next/navigation";
import { AuthError } from "next-auth";
import bcrypt from "bcryptjs";
import { signIn } from "@/auth";
import connectDB from "@/lib/mongodb";
import User from "@/models/User";

function back(qs) {
  redirect(`/login?${qs}`);
}

export async function signInAction(formData) {
  const email = String(formData.get("email") || "");
  const password = String(formData.get("password") || "");
  const callbackUrl = String(formData.get("callbackUrl") || "/dashboard");
  try {
    await signIn("credentials", { email, password, redirectTo: callbackUrl });
  } catch (error) {
    if (error instanceof AuthError) back(`error=1&callbackUrl=${encodeURIComponent(callbackUrl)}`);
    throw error; // re-throw the NEXT_REDIRECT that signIn uses on success
  }
}

export async function registerAction(formData) {
  const name = String(formData.get("name") || "").trim();
  const email = String(formData.get("email") || "").toLowerCase().trim();
  const password = String(formData.get("password") || "");
  const callbackUrl = String(formData.get("callbackUrl") || "/dashboard");

  if (!email || password.length < 6) back("error=invalid&mode=register");

  await connectDB();
  if (await User.findOne({ email })) back("error=exists&mode=register");

  const passwordHash = await bcrypt.hash(password, 10);
  await User.create({ name: name || email.split("@")[0], email, passwordHash });

  try {
    await signIn("credentials", { email, password, redirectTo: callbackUrl });
  } catch (error) {
    if (error instanceof AuthError) back("error=1");
    throw error;
  }
}
