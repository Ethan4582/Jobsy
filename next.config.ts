import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

initOpenNextCloudflareForDev();

const nextConfig = {
  images: {
    remotePatterns: [
      { protocol: "https" as const, hostname: "www.google.com" },
      { protocol: "https" as const, hostname: "*.googleusercontent.com" },
    ],
  },
  poweredByHeader: false,
  devIndicators: false as const,
  async redirects() {
    return [
      { source: "/term", destination: "/terms-of-service", permanent: true },
      { source: "/terms", destination: "/terms-of-service", permanent: true },
    ];
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
