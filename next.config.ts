import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The default route opens the login page.
  async redirects() {
    return [{ source: "/", destination: "/login", permanent: false }];
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    resolveAlias: {
      // pdf.js optional Node `canvas` — stub for the browser bundle.
      canvas: "./empty-module.ts",
    },
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
