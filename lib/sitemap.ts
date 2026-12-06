import { getCloudflareContext } from "@opennextjs/cloudflare";
import { companyPath, jobPath } from "@/lib/jobs/presentation";
import type { JobSnapshot } from "@/lib/jobs/types";

export const sitemapSize = 40000;
export const siteUrl = () => (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
const staticPaths = ["/", "/jobs", "/companies", "/about", "/submit", "/terms-of-service", "/feature-request"];
export interface SitemapEntry { path: string; updated?: string }

export function snapshotSitemap(snapshot: JobSnapshot): SitemapEntry[] {
  return [
    ...staticPaths.map(path => ({ path })),
    ...snapshot.companies.filter(company => company.openRoleCount > 0).flatMap(company => [{ path: companyPath(company.slug), updated: company.lastScannedAt }, { path: `/companies/${encodeURIComponent(company.slug)}/jobs`, updated: company.lastScannedAt }]),
    ...snapshot.jobs.filter(job => job.status === "open").map(job => ({ path: jobPath(job), updated: job.lastSeenAt })),
  ];
}
async function local(): Promise<SitemapEntry[]> {
  const { readFile } = await import("node:fs/promises");
  try { return snapshotSitemap(JSON.parse(await readFile("data/jobs.local.json", "utf8"))); }
  catch (error) { if ((error as NodeJS.ErrnoException).code === "ENOENT") return staticPaths.map(path => ({ path })); throw error; }
}
export async function sitemapPage(page: number): Promise<SitemapEntry[]> {
  if (process.env.NODE_ENV === "development") return (await local()).slice(page * sitemapSize, (page + 1) * sitemapSize);
  const { env } = await getCloudflareContext({ async: true });
  const result = await env.DB.prepare(`SELECT kind, slug, external_id, updated FROM (
    SELECT 'job' AS kind, company_slug AS slug, external_id, last_seen_at AS updated FROM jobs WHERE status = 'open'
    UNION ALL SELECT 'company', slug, '', last_scanned_at FROM companies WHERE open_role_count > 0
    UNION ALL SELECT 'company-jobs', slug, '', last_scanned_at FROM companies WHERE open_role_count > 0
  ) ORDER BY kind, slug, external_id LIMIT ? OFFSET ?`).bind(page === 0 ? sitemapSize - staticPaths.length : sitemapSize, Math.max(0, page * sitemapSize - staticPaths.length)).all<{ kind: string; slug: string; external_id: string; updated: string }>();
  const entries = result.results.map(row => ({ path: row.kind === "job" ? jobPath({ companySlug: row.slug, externalId: row.external_id }) : row.kind === "company" ? companyPath(row.slug) : `/companies/${encodeURIComponent(row.slug)}/jobs`, updated: row.updated }));
  return page === 0 ? [...staticPaths.map(path => ({ path })), ...entries] : entries;
}
export async function sitemapPages(): Promise<number> {
  if (process.env.NODE_ENV === "development") return Math.max(1, Math.ceil((await local()).length / sitemapSize));
  const { env } = await getCloudflareContext({ async: true });
  const row = await env.DB.prepare("SELECT (SELECT COUNT(*) FROM jobs WHERE status = 'open') + 2 * (SELECT COUNT(*) FROM companies WHERE open_role_count > 0) AS total").first<{ total: number }>();
  return Math.max(1, Math.ceil(((row?.total || 0) + staticPaths.length) / sitemapSize));
}
export function escapeXml(value: string): string {
  return value.replace(/[<>&"']/g, character => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&apos;" })[character]!);
}
