import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Default (false) makes Vercel 308-redirect /api/auth/login/ ->
  // /api/auth/login, which breaks every Django POST (login, job cards).
  // Keep trailing slashes so /api/* reaches Django exactly as called.
  trailingSlash: true,
};

export default nextConfig;
