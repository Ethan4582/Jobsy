import { escapeXml, sitemapPages, siteUrl } from "@/lib/sitemap";
export const dynamic = "force-dynamic";
export async function GET() {
  const pages = await sitemapPages();
  const body = `<?xml version="1.0" encoding="UTF-8"?><sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${Array.from({ length: pages }, (_, page) => `<sitemap><loc>${escapeXml(`${siteUrl()}/sitemaps/${page}.xml`)}</loc></sitemap>`).join("")}</sitemapindex>`;
  return new Response(body, { headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=300" } });
}
