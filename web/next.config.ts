import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Every page here depends on who is logged in (their dialect renames the
  // figures and dancers), so pages are rendered per request, like the Rails
  // app they replace. Rendering each response in one piece also keeps real
  // HTTP statuses for redirects and 404s. Cache Components would stream
  // instead; adopting it is a separate project.
  cacheComponents: false,
  poweredByHeader: false,
  // Build a self-contained server (.next/standalone) that carries only the
  // node_modules it needs, so a deploy is one tarball and no `npm install`.
  output: "standalone",
  // The Rails app's yarn.lock in the parent directory is not ours.
  turbopack: { root: path.resolve(__dirname) },
  // Load these with Node's own require instead of bundling them.
  serverExternalPackages: ["bcryptjs"],
  sassOptions: {
    loadPaths: ["node_modules"],
    // Bootstrap 3's Sass predates the module system.
    quietDeps: true,
    silenceDeprecations: ["import", "global-builtin", "color-functions", "slash-div"],
  },
};

export default nextConfig;
