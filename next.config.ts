import type { NextConfig } from "next";

/** Set by the GitHub Pages workflow: build a static site served from /Hunter. */
const pages = process.env.GITHUB_PAGES === "true";
const basePath = pages ? "/Hunter" : "";

const nextConfig: NextConfig = {
  ...(pages && {
    output: "export",
    basePath,
    trailingSlash: true,
    images: { loader: "custom", loaderFile: "./src/lib/image-loader.ts" },
  }),
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
  // a static export can't use these, so only the normal build turns them on
  cacheComponents: !pages,
  partialPrefetching: !pages,
  reactStrictMode: true,
  transpilePackages: ["three"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
      // Import GLSL shaders as strings: import frag from "./x.frag"
      "*.{glsl,vert,frag}": {
        loaders: ["raw-loader"],
        as: "*.js",
      },
    },
  },
};

export default nextConfig;
