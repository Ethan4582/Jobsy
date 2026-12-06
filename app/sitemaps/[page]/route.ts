import { escapeXml, sitemapPage, sitemapPages, siteUrl } from "@/lib/sitemap";
export const dynamic = "force-dynamic";
export async function GET(_request: Request, { params }: { params: Promise<{ page: string }> }) {
  const value = (await params).page;
  if (!/^\d+\.xml$/.test(value)) return new Response("Not found", { status: 404 });
  const page = Number(value.slice(0, -4));
  if (!Number.isSafeInteger(page) || page >= await sitemapPages()) return new Response("Not found", { status: 404 });
  const entries = await sitemapPage(page);
  const body = `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${entries.map(entry => `<url><loc>${escapeXml(siteUrl() + entry.path)}</loc>${entry.updated && !Number.isNaN(Date.parse(entry.updated)) ? `<lastmod>${new Date(entry.updated).toISOString()}</lastmod>` : ""}</url>`).join("")}</urlset>`;
  return new Response(body, { headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=300" } });
}
