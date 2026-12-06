import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    sitemap: `${(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "")}/sitemap.xml`,
    rules: [
      { userAgent: "*", allow: ["/", "/jobs", "/companies"], disallow: ["/api/", "/admin", "/admin-login", "/issue"] },
      { userAgent: ["GPTBot", "CCBot", "anthropic-ai", "ClaudeBot"], disallow: "/" },
    ],
  };
}
