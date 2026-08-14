// /api/pages — list + create builder pages.
// Exercises the full Next.js + MongoDB stack. If the database isn't configured
// yet, responds 503 with guidance rather than crashing (the UI screens render
// without a DB connection).
import { NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";
import Page from "@/models/Page";
import { auth } from "@/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await connectDB();
    const pages = await Page.find().sort({ updatedAt: -1 }).lean();
    return NextResponse.json({ pages });
  } catch (err) {
    return NextResponse.json(
      { error: err.message, hint: "Set MONGODB_URI in .env.local and run `npm run seed`." },
      { status: 503 }
    );
  }
}

export async function POST(request) {
  // Creating a page requires a signed-in user; the owner is pinned to the
  // session, never trusted from the request body (these pages render publicly).
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    await connectDB();
    const body = await request.json();
    const page = await Page.create({ ...body, ownerId: session.user.id });
    return NextResponse.json({ page }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 400 });
  }
}
