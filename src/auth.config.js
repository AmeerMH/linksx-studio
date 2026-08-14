// auth.config.js — the EDGE-SAFE half of the Auth.js config.
// Imported by both middleware (Edge runtime) and the full src/auth.js (Node).
// MUST NOT import mongoose/bcrypt — those only live in src/auth.js's provider.
export const authConfig = {
  trustHost: true,
  session: { strategy: "jwt" },
  pages: { signIn: "/login" },
  providers: [], // the Credentials provider is added in src/auth.js
  callbacks: {
    // runs in middleware to gate protected routes
    authorized({ auth, request: { nextUrl } }) {
      const isLoggedIn = !!auth?.user;
      const PROTECTED = ["/dashboard", "/editor", "/analytics", "/settings", "/domains"];
      const isProtected = PROTECTED.some((p) => nextUrl.pathname.startsWith(p));
      if (isProtected) return isLoggedIn; // false → redirect to pages.signIn
      return true;
    },
    async jwt({ token, user }) {
      if (user) token.id = user.id;
      return token;
    },
    async session({ session, token }) {
      if (token?.id) session.user.id = token.id;
      return session;
    },
  },
};
