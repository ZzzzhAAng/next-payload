import type { NextConfig } from "next";

// Server-side API requests can use an internal address while images are public.
const mediaOrigin = new URL(
  process.env.MEDIA_ORIGIN?.trim() || process.env.PAYLOAD_API_URL || "http://localhost:3000/api",
);

const isLocalHostname = ["localhost", "127.0.0.1", "[::1]"].includes(
  mediaOrigin.hostname,
);

const nextConfig: NextConfig = {
  // Allow the dev server to be opened via 127.0.0.1 as well as localhost.
  allowedDevOrigins: ["127.0.0.1"],
  async redirects() {
    // Content lives under /zh and /en; the bare root goes to the default locale.
    return [
      {
        source: "/",
        destination: "/zh",
        permanent: false,
      },
    ];
  },
  images: {
    // Media files are served by the CMS; in local development that is a
    // private-network address, which Next.js blocks by default.
    dangerouslyAllowLocalIP: isLocalHostname,
    remotePatterns: [
      {
        protocol: mediaOrigin.protocol.slice(0, -1) as "http" | "https",
        hostname: mediaOrigin.hostname,
        port: mediaOrigin.port,
        pathname: "/api/media/file/**",
      },
    ],
  },
  experimental: {
    agentFeedback: true,
  },
  // The prerendered shell sends 200 before a CMS slug can return notFound().
  // Cache public data in lib/api.ts without streaming that shell.
  cacheComponents: false,
  expireTime: 86400,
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
