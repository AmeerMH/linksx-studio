// Auth.js route handlers (sign in / out, session, callbacks).
import { handlers } from "@/auth";

export const runtime = "nodejs";
export const { GET, POST } = handlers;
