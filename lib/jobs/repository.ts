import { getCloudflareContext } from "@opennextjs/cloudflare";
import { diversifyRecentJobs } from "@/lib/jobs/diversify";
import type { CompanyRecord, JobQuery, JobQueryResult, JobSnapshot, NormalizedJob } from "@/lib/jobs/types";

function emptySnapshot(): JobSnapshot {
  return { version: 1, generatedAt: "", companies: [], jobs: [] };
}

async function getLocalSnapshot(): Promise<JobSnapshot> {
  if (process.env.NODE_ENV !== "development") return emptySnapshot();

  try {
    const { readFile } = await import("node:fs/promises");
    return JSON.parse(await readFile("data/jobs.local.json", "utf8")) as JobSnapshot;
  } catch {
    return emptySnapshot();
  }
}

interface D1JobRow {
  id: string;
  source_key: string;
  external_id: string;
  provider: NormalizedJob["provider"];
  company_slug: string;
  company_name: string;
  title: string;
  department: string;
  role_category: NormalizedJob["roleCategory"];
  location_raw: string;
  location_type: NormalizedJob["locationType"];
  country: string;
  employment_type: NormalizedJob["employmentType"];
  experience: string;
  salary: string;
  description: string;
  description_snippet: string;
  job_url: string;
  apply_url: string;
  published_at: string;
  first_seen_at: string;
  last_seen_at: string;
  closed_at: string;
  status: NormalizedJob["status"];
  enrichment_json?: string;
}

interface D1CompanyRow {
  slug: string;
  name: string;
  careers_url: string;
  canonical_careers_url: string;
  website_url: string;
  linkedin_url: string;
  provider: CompanyRecord["provider"];
  scan_status: CompanyRecord["scanStatus"];
  scan_message: string;
  last_scanned_at: string;
  open_role_count: number;
  profile_json?: string;
}

function toJob(row: D1JobRow): NormalizedJob {
  return {
    id: row.id,
    sourceKey: row.source_key,
    externalId: row.external_id,
    provider: row.provider,
    companySlug: row.company_slug,
    companyName: row.company_name,
    title: row.title,
    department: row.department,
    roleCategory: row.role_category,
    locationRaw: row.location_raw,
    locationType: row.location_type,
    country: row.country,
    employmentType: row.employment_type,
    experience: row.experience,
    salary: row.salary,
    description: row.description,
    descriptionSnippet: row.description_snippet,
    jobUrl: row.job_url,
    applyUrl: row.apply_url,
    publishedAt: row.published_at,
    firstSeenAt: row.first_seen_at,
    lastSeenAt: row.last_seen_at,
    closedAt: row.closed_at,
    status: row.status,
    enrichment:
      row.enrichment_json && row.enrichment_json !== "{}"
        ? JSON.parse(row.enrichment_json)
        : undefined,
  };
}

function toCompany(row: D1CompanyRow): CompanyRecord {
  return {
    slug: row.slug,
    name: row.name,
    careersUrl: row.careers_url,
    canonicalCareersUrl: row.canonical_careers_url,
    websiteUrl: row.website_url,
    linkedinUrl: row.linkedin_url,
    provider: row.provider,
    scanStatus: row.scan_status,
    scanMessage: row.scan_message,
    lastScannedAt: row.last_scanned_at,
    openRoleCount: row.open_role_count,
    profile: row.profile_json ? JSON.parse(row.profile_json) : {},
  };
}

async function getD1(): Promise<D1Database | null> {
  // `next dev` intentionally reads the bundled snapshot so `bun run scan`
  // refreshes the UI without requiring Cloudflare credentials or a local D1.
  if (process.env.NODE_ENV === "development") return null;
  try {
    const context = await getCloudflareContext({ async: true });
    return context.env.DB ?? null;
  } catch {
    return null;
  }
}

function jobSortDate(job: NormalizedJob): string {
  return job.firstSeenAt;
}

function filterLocalJobs(snapshot: JobSnapshot, query: JobQuery): NormalizedJob[] {
  const terms = query.q?.toLowerCase().trim().split(/\s+/).filter(Boolean) || [];
  const days = Number(query.date || 0);
  const cutoff = days > 0 ? Date.now() - days * 24 * 60 * 60 * 1000 : 0;

  return snapshot.jobs
    .filter((job) => job.status === "open")
    .filter((job) => !query.category || job.roleCategory === query.category)
    .filter((job) => !query.locationType || job.locationType === query.locationType)
    .filter((job) => !query.country || job.country === query.country)
    .filter((job) => !query.employmentType || job.employmentType === query.employmentType)
    .filter((job) => !query.company || job.companySlug === query.company)
    .filter((job) => !cutoff || new Date(job.firstSeenAt).getTime() >= cutoff)
    .filter((job) => {
      if (terms.length === 0) return true;
      const haystack = [job.title, job.companyName, job.department, job.roleCategory, job.descriptionSnippet].join(" ").toLowerCase();
      return terms.every((term) => haystack.includes(term));
    })
    .sort((a, b) => jobSortDate(b).localeCompare(jobSortDate(a)) || a.id.localeCompare(b.id));
}

function ftsQuery(value: string): string {
  return value
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((term) => `"${term.replaceAll('"', '""')}"*`)
    .join(" AND ");
}

export async function queryJobs(query: JobQuery = {}): Promise<JobQueryResult> {
  const page = Math.max(1, query.page || 1);
  const limit = Math.min(50, Math.max(1, query.limit || 30));
  const db = await getD1();

  if (db) {
    try {
      const conditions = ["j.status = 'open'"];
      const params: Array<string | number> = [];
      if (query.q?.trim()) {
        conditions.push("j.rowid IN (SELECT rowid FROM jobs_fts WHERE jobs_fts MATCH ?)");
        params.push(ftsQuery(query.q));
      }
      if (query.category) {
        conditions.push("j.role_category = ?");
        params.push(query.category);
      }
      if (query.locationType) {
        conditions.push("j.location_type = ?");
        params.push(query.locationType);
      }
      if (query.country) {
        conditions.push("j.country = ?");
        params.push(query.country);
      }
      if (query.employmentType) {
        conditions.push("j.employment_type = ?");
        params.push(query.employmentType);
      }
      if (query.company) {
        conditions.push("j.company_slug = ?");
        params.push(query.company);
      }
      const days = Number(query.date || 0);
      if (days > 0) {
        conditions.push("j.first_seen_at >= datetime('now', ?)");
        params.push(`-${days} days`);
      }

      const where = conditions.join(" AND ");
      const countRow = await db.prepare(`SELECT COUNT(*) AS total FROM jobs j WHERE ${where}`).bind(...params).first<{ total: number }>();
      const result = await db
        .prepare(`SELECT j.* FROM jobs j WHERE ${where} ORDER BY j.first_seen_at DESC, j.id ASC LIMIT ? OFFSET ?`)
        .bind(...params, limit, (page - 1) * limit)
        .all<D1JobRow>();
      const total = Number(countRow?.total || 0);
      return { jobs: result.results.map(toJob), total, page, pageCount: Math.max(1, Math.ceil(total / limit)) };
    } catch (error) {
      console.warn("D1 query failed; using the local snapshot.", error);
    }
  }

  const filtered = filterLocalJobs(await getLocalSnapshot(), query);
  return {
    jobs: filtered.slice((page - 1) * limit, page * limit),
    total: filtered.length,
    page,
    pageCount: Math.max(1, Math.ceil(filtered.length / limit)),
  };
}

export async function getRecentJobs(limit = 30): Promise<NormalizedJob[]> {
  const db = await getD1();
  let candidates: NormalizedJob[] = [];

  if (db) {
    try {
      const result = await db.prepare(`
        WITH ranked AS (
          SELECT j.*, ROW_NUMBER() OVER (
            PARTITION BY j.company_slug
            ORDER BY j.first_seen_at DESC, j.id ASC
          ) AS company_rank
          FROM jobs j
          WHERE j.status = 'open'
        )
        SELECT * FROM ranked
        WHERE company_rank <= 6
        ORDER BY first_seen_at DESC, id ASC
        LIMIT ?
      `).bind(Math.max(limit * 8, 120)).all<D1JobRow>();
      candidates = result.results.map(toJob);
    } catch (error) {
      console.warn("D1 recent-feed query failed; using the local snapshot.", error);
    }
  }

  if (candidates.length === 0) {
    candidates = (await getLocalSnapshot()).jobs;
  }

  const dailySeed = new Date().toISOString().slice(0, 10);
  return diversifyRecentJobs(candidates, limit, dailySeed);
}

export async function getJobById(id: string): Promise<NormalizedJob | null> {
  const db = await getD1();
  if (db) {
    try {
      const row = await db.prepare("SELECT * FROM jobs WHERE id = ? LIMIT 1").bind(id).first<D1JobRow>();
      if (row) return toJob(row);
    } catch (error) {
      console.warn("D1 job lookup failed; using the local snapshot.", error);
    }
  }
  return (await getLocalSnapshot()).jobs.find((job) => job.id === id) || null;
}

export async function getCompanies(): Promise<CompanyRecord[]> {
  const db = await getD1();
  if (db) {
    try {
      const result = await db.prepare("SELECT * FROM companies ORDER BY open_role_count DESC, name ASC LIMIT 500").all<D1CompanyRow>();
      return result.results.map(toCompany);
    } catch (error) {
      console.warn("D1 company query failed; using the local snapshot.", error);
    }
  }
  return [...(await getLocalSnapshot()).companies].sort((a, b) => b.openRoleCount - a.openRoleCount || a.name.localeCompare(b.name));
}

export async function getJobByCompanyAndExternalId(company: string, externalId: string): Promise<NormalizedJob | null> {
  const db = await getD1();
  if (db) {
    const row = await db.prepare("SELECT * FROM jobs WHERE company_slug = ? AND external_id = ? LIMIT 1")
      .bind(company, externalId).first<D1JobRow>();
    return row ? toJob(row) : null;
  }
  return (await getLocalSnapshot()).jobs.find((job) => job.companySlug === company && job.externalId === externalId) || null;
}

export async function getCompanyBySlug(slug: string): Promise<CompanyRecord | null> {
  const companies = await getCompanies();
  return companies.find((company) => company.slug === slug) || null;
}

export async function getRelatedJobs(job: NormalizedJob): Promise<{ companyJobs: NormalizedJob[]; relatedJobs: NormalizedJob[] }> {
  const [companyResult, relatedResult] = await Promise.all([
    queryJobs({ company: job.companySlug, limit: 8 }),
    queryJobs({ category: job.roleCategory, limit: 10 }),
  ]);
  return {
    companyJobs: companyResult.jobs.filter((candidate) => candidate.id !== job.id).slice(0, 6),
    relatedJobs: relatedResult.jobs.filter((candidate) => candidate.id !== job.id && candidate.companySlug !== job.companySlug).slice(0, 6),
  };
}

export async function getSnapshotGeneratedAt(): Promise<string> {
  return (await getLocalSnapshot()).generatedAt;
}
