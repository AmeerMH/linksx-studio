// proxy.js — Next.js 16's request-gating convention (formerly "middleware").
// Uses the edge-safe auth config to redirect unauthenticated users away from
// protected routes to /login (preserving where they were headed).
import NextAuth from "next-auth";
import { authConfig } from "@/auth.config";

const { auth } = NextAuth(authConfig);

export default auth((req) => {
  if (!req.auth) {
    const url = new URL("/login", req.nextUrl.origin);
    // preserve the full path + query (e.g. /editor?slug=foo) so the post-login
    // redirect returns the user to exactly where they were headed
    url.searchParams.set("callbackUrl", req.nextUrl.pathname + req.nextUrl.search);
    return Response.redirect(url);
  }
});

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/editor/:path*",
    "/analytics/:path*",
    "/settings/:path*",
    "/domains/:path*",
  ],
};
