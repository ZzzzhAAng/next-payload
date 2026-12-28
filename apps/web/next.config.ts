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

// Keep Cache Components off so a partial shell does not send 200 before the CMS
// lookup finishes. lib/api.ts caches the validated DTOs independently.
const nextConfig: NextConfig = {
  async redirects() {
    return [{ source: "/home", destination: "/", permanent: true }];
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
