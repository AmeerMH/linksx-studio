/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Allow an isolated build dir (used by the preview server so it never collides
  // with a separately-running `next dev` on the same project).
  distDir: process.env.NEXT_DIST_DIR || ".next",
};

export default nextConfig;
