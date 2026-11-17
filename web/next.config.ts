import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Every page here depends on who is logged in (their dialect renames the
  // figures and dancers), so pages are rendered per request, like the Rails
  // app they replace. Rendering each response in one piece also keeps real
  // HTTP statuses for redirects and 404s. Cache Components would stream
  // instead; adopting it is a separate project.
  cacheComponents: false,
  poweredByHeader: false,
};

export default nextConfig;
