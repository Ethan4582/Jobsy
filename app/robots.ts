import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: ["/", "/jobs", "/companies"], disallow: ["/api/"] },
      { userAgent: ["GPTBot", "CCBot", "anthropic-ai", "ClaudeBot"], disallow: "/" },
    ],
  };
}
