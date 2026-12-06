import type { NextConfig } from "next";

/** Deployments built with NEXT_PUBLIC_ALLOW_INDEXING=false (e.g. a staging copy) tell search engines to drop every URL. */
const noindexDeployment = process.env.NEXT_PUBLIC_ALLOW_INDEXING === "false";

const nextConfig: NextConfig = {
  cacheComponents: true,
  async headers() {
    return noindexDeployment ? [{ source: "/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] }] : [];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  images: {
    // Uploaded media lives in Vercel Blob storage.
    remotePatterns: [{ protocol: "https", hostname: "*.public.blob.vercel-storage.com" }],
    formats: ["image/avif", "image/webp"],
  },
};

export default nextConfig;
