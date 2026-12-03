import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* Every page here is an authenticated, per-request dashboard view — nothing
     benefits from static prerendering, so Cache Components' prerender-by-default
     behavior just adds friction. Plain dynamic rendering is what we want. */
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
