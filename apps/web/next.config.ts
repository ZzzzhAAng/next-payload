import type { NextConfig } from "next";

const payloadAPIURL = (() => {
  try {
    return new URL(process.env.PAYLOAD_API_URL ?? "http://localhost:3000/api");
  } catch {
    return new URL("http://localhost:3000/api");
  }
})();

const isLocalHostname = ["localhost", "127.0.0.1", "[::1]"].includes(
  payloadAPIURL.hostname,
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
        protocol: payloadAPIURL.protocol.replace(":", "") as "http" | "https",
        hostname: payloadAPIURL.hostname,
        port: payloadAPIURL.port,
      },
    ],
  },
  experimental: {
    agentFeedback: true,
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
