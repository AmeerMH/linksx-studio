// /api/register — create an email/password account.
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import connectDB from "@/lib/mongodb";
import User from "@/models/User";

export const runtime = "nodejs";

export async function POST(request) {
  try {
    const { name, email, password } = await request.json();
    if (!email || !password) {
      return NextResponse.json({ error: "Email and password are required." }, { status: 400 });
    }
    if (String(password).length < 6) {
      return NextResponse.json({ error: "Password must be at least 6 characters." }, { status: 400 });
    }

    await connectDB();
    const normEmail = String(email).toLowerCase().trim();
    if (await User.findOne({ email: normEmail })) {
      return NextResponse.json({ error: "An account with that email already exists." }, { status: 409 });
    }

    const passwordHash = await bcrypt.hash(String(password), 10);
    const user = await User.create({
      name: name?.trim() || normEmail.split("@")[0],
      email: normEmail,
      passwordHash,
    });

    return NextResponse.json(
      { ok: true, user: { id: user._id.toString(), email: user.email, name: user.name } },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
