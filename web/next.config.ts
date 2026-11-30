import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // .next/standalone gets a minimal server.js and only the node_modules it needs (for a container image).
  // `next start` still works, with a warning; the standalone server is `node .next/standalone/server.js`.
  output: "standalone",
  // Opening the app lands on the family view; the elder's phone app is at /shield. Not permanent, so a browser
  // that saw it once still follows any later change.
  async redirects() {
    return [{ source: "/", destination: "/family", permanent: false }];
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
