import type { NextConfig } from "next";

const mediaOrigin = new URL(
  process.env.MEDIA_ORIGIN || process.env.PAYLOAD_API_URL || "http://localhost:3000/api",
);

const local = ["localhost", "127.0.0.1", "[::1]"].includes(mediaOrigin.hostname);
const mediaHosts = new Set([mediaOrigin.hostname]);
// Without an explicit media host, Next may normalize the local CMS request to localhost.
if (local && !process.env.MEDIA_ORIGIN) mediaHosts.add("localhost");

// Keep Cache Components off so a partial shell does not send 200 before the CMS
// lookup finishes. lib/api.ts caches the validated DTOs independently.
const nextConfig: NextConfig = {
  async redirects() {
    return [
      { source: "/", destination: "/zh", permanent: true },
      { source: "/home", destination: "/zh", permanent: true },
      { source: "/:lang(zh|en)/home", destination: "/:lang", permanent: true },
      { source: "/preview", destination: "/zh/preview", permanent: true },
    ];
  },
  images: {
    // Media files are served by the CMS; in local development that is a
    // private-network address, which Next.js blocks by default.
    dangerouslyAllowLocalIP: local,
    maximumRedirects: 0,
    remotePatterns: [...mediaHosts].map((hostname) => ({
      protocol: mediaOrigin.protocol.slice(0, -1) as "http" | "https",
      hostname,
      port: mediaOrigin.port,
      pathname: "/api/media/file/**",
    })),
  },
  experimental: {
    agentFeedback: true,
  },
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
