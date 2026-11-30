import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // .next/standalone gets a minimal server.js and only the node_modules it needs (for a container image).
  // `next start` still works, with a warning; the standalone server is `node .next/standalone/server.js`.
  output: "standalone",
  // Opening the app lands on the family view; the elder's phone app is at /shield. A host with no backend (for
  // example Vercel on its own) sets WISPRCARE_HOME=/shield at build time, since the elder's screens need none.
  // Not permanent, so a browser that saw it once still follows any later change.
  async redirects() {
    const asked = process.env.WISPRCARE_HOME ?? "";
    const home = asked.startsWith("/") ? asked : "/family";
    return [{ source: "/", destination: home, permanent: false }];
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
