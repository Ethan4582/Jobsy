import { matchesFilter, selectedValues } from "@/lib/jobs/filters";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { diversifyRecentJobs } from "@/lib/jobs/diversify";
import type { CompanyRecord, JobQuery, JobQueryResult, JobSnapshot, NormalizedJob, ScanRunSummary } from "@/lib/jobs/types";
import { applyOverrides } from "@/lib/jobs/overrides";
import { readLocalOverrides } from "@/lib/admin/store";

function emptySnapshot(): JobSnapshot {
  return { version: 1, generatedAt: "", companies: [], jobs: [] };
}

async function getLocalSnapshot(): Promise<JobSnapshot> {
  if (process.env.NODE_ENV !== "development") return emptySnapshot();

  try {
    const { readFile } = await import("node:fs/promises");
    const snapshot = JSON.parse(await readFile("data/jobs.local.json", "utf8")) as JobSnapshot;
    // Admin edits made in `next dev` live beside the snapshot and win on read.
    return applyOverrides(snapshot, await readLocalOverrides());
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
  family?: NormalizedJob["family"];
  specialization?: string;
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
    family: row.family,
    specialization: row.specialization,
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
    .filter((job) => matchesFilter(job.roleCategory, query.category))
    .filter((job) => !query.family || job.family === query.family)
    .filter((job) => !query.specialization || job.specialization === query.specialization)
    .filter((job) => matchesFilter(job.locationType, query.locationType))
    .filter((job) => matchesFilter(job.country, query.country))
    .filter((job) => matchesFilter(job.employmentType, query.employmentType))
    .filter((job) => !query.company || job.companySlug === query.company)
    .filter((job) => !query.excludeCompany || job.companySlug !== query.excludeCompany)
    .filter((job) => !query.excludeId || job.id !== query.excludeId)
    .filter((job) => !cutoff || new Date(job.firstSeenAt).getTime() >= cutoff)
    .filter((job) => {
      if (terms.length === 0) return true;
      const haystack = [job.title, job.companyName, job.department, job.roleCategory, job.descriptionSnippet, job.description].join(" ").toLowerCase();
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

function jobConditions(query: JobQuery): { conditions: string[]; params: Array<string | number> } {
  const conditions = ["j.status = 'open'"];
  const params: Array<string | number> = [];
  if (query.q?.trim()) {
    conditions.push("j.rowid IN (SELECT rowid FROM jobs_fts WHERE jobs_fts MATCH ?)");
    params.push(ftsQuery(query.q));
  }
  if (query.family) { conditions.push("j.family = ?"); params.push(query.family); }
  if (query.specialization) { conditions.push("j.specialization = ?"); params.push(query.specialization); }
  const categoryValues = selectedValues(query.category);
  if (categoryValues.length) {
    conditions.push(`j.role_category IN (${categoryValues.map(() => "?").join(", ")})`);
    params.push(...categoryValues);
  }
  const locationTypeValues = selectedValues(query.locationType);
  if (locationTypeValues.length) {
    conditions.push(`j.location_type IN (${locationTypeValues.map(() => "?").join(", ")})`);
    params.push(...locationTypeValues);
  }
  const countryValues = selectedValues(query.country);
  if (countryValues.length) {
    conditions.push(`j.country IN (${countryValues.map(() => "?").join(", ")})`);
    params.push(...countryValues);
  }
  const employmentTypeValues = selectedValues(query.employmentType);
  if (employmentTypeValues.length) {
    conditions.push(`j.employment_type IN (${employmentTypeValues.map(() => "?").join(", ")})`);
    params.push(...employmentTypeValues);
  }
  if (query.company) {
    conditions.push("j.company_slug = ?");
    params.push(query.company);
  }
  if (query.excludeCompany) { conditions.push("j.company_slug != ?"); params.push(query.excludeCompany); }
  if (query.excludeId) { conditions.push("j.id != ?"); params.push(query.excludeId); }
  const days = Number(query.date || 0);
  if (days > 0) {
    conditions.push("julianday(j.first_seen_at) >= julianday('now', ?)");
    params.push(`-${days} days`);
  }

  return { conditions, params };
}

export async function queryJobs(query: JobQuery = {}): Promise<JobQueryResult> {
  const page = Number.isFinite(query.page) ? Math.max(1, Math.floor(query.page!)) : 1;
  const limit = Number.isFinite(query.limit) ? Math.min(50, Math.max(1, Math.floor(query.limit!))) : 30;
  const seed = new Date().toISOString().slice(0, 10);
  const numericSeed = Number(seed.replaceAll("-", ""));
  const db = await getD1();

  if (db) {
    try {
      const { conditions, params } = jobConditions(query);
      const where = conditions.join(" AND ");
      const countRow = await db.prepare(`SELECT COUNT(*) AS total FROM jobs j WHERE ${where}`).bind(...params).first<{ total: number }>();
      const result = await db
        .prepare(`WITH ranked AS (
          SELECT j.*, ROW_NUMBER() OVER (PARTITION BY j.company_slug ORDER BY j.first_seen_at DESC, j.id ASC) AS company_rank
          FROM jobs j WHERE ${where}
        ) SELECT * FROM ranked ORDER BY company_rank,
          substr(company_slug || company_slug, (? % length(company_slug)) + 1, length(company_slug)),
          company_slug LIMIT ? OFFSET ?`)
        .bind(...params, numericSeed, limit, (page - 1) * limit)
        .all<D1JobRow>();
      const total = Number(countRow?.total || 0);
      return { jobs: result.results.map(toJob), total, page, pageCount: Math.max(1, Math.ceil(total / limit)) };
    } catch (error) {
      console.warn("D1 query failed; using the local snapshot.", error);
    }
  }

  const matching = filterLocalJobs(await getLocalSnapshot(), query);
  const filtered = diversifyRecentJobs(matching, matching.length, seed);
  return {
    jobs: filtered.slice((page - 1) * limit, page * limit),
    total: filtered.length,
    page,
    pageCount: Math.max(1, Math.ceil(filtered.length / limit)),
  };
}

export async function getRecentJobs(limit = 30): Promise<NormalizedJob[]> {
  return (await queryJobs({ limit })).jobs;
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

export async function getCompanyLocations(slug: string): Promise<string[]> {
  const db = await getD1();
  if (db) {
    const result = await db.prepare("SELECT DISTINCT country FROM jobs WHERE company_slug = ? AND status = 'open' AND country != 'Unspecified' AND country != '' ORDER BY country").bind(slug).all<{ country: string }>();
    return result.results.map(row => row.country);
  }
  const snapshot = await getLocalSnapshot();
  return [...new Set(snapshot.jobs.filter(job => job.companySlug === slug && job.status === "open" && job.country && job.country !== "Unspecified").map(job => job.country))].sort();
}

export async function getRelatedJobs(job: NormalizedJob): Promise<{ companyJobs: NormalizedJob[]; relatedJobs: NormalizedJob[] }> {
  const [companyResult, specificResult, familyResult] = await Promise.all([
    queryJobs({ company: job.companySlug, excludeId: job.id, limit: 10 }),
    queryJobs({ ...(job.specialization ? { specialization: job.specialization } : { category: job.roleCategory }), excludeCompany: job.companySlug, limit: 50 }),
    job.family ? queryJobs({ family: job.family, excludeCompany: job.companySlug, limit: 50 }) : Promise.resolve({ jobs: [] }),
  ]);
  const counts = new Map<string, number>();
  const seen = new Set<string>();
  const relatedJobs = [...specificResult.jobs, ...familyResult.jobs].filter(candidate => {
    const count = counts.get(candidate.companySlug) || 0;
    if (seen.has(candidate.id) || count >= 2) return false;
    seen.add(candidate.id);
    counts.set(candidate.companySlug, count + 1);
    return true;
  }).slice(0, 6);
  return { companyJobs: companyResult.jobs, relatedJobs };
}

export async function getSnapshotGeneratedAt(): Promise<string> {
  const db = await getD1();
  if (db) {
    const row = await db.prepare("SELECT MAX(last_scanned_at) AS generated_at FROM companies").first<{ generated_at: string }>();
    return row?.generated_at || "";
  }
  return (await getLocalSnapshot()).generatedAt;
}

export interface FacetCount {
  value: string;
  count: number;
}

export interface NavFacets {
  countries: FacetCount[];
  categories: FacetCount[];
}

interface FacetJobRow {
  companySlug: string;
  country: string;
  roleCategory: string;
  locationType: string;
  employmentType: string;
  firstSeenAt: string;
}

async function getOpenJobFacetRows(): Promise<FacetJobRow[]> {
  const db = await getD1();
  if (db) {
    try {
      const res = await db
        .prepare(
          "SELECT company_slug, country, role_category, location_type, employment_type, first_seen_at FROM jobs WHERE status = 'open'",
        )
        .all<{
          company_slug: string;
          country: string;
          role_category: string;
          location_type: string;
          employment_type: string;
          first_seen_at: string;
        }>();
      return res.results.map((r) => ({
        companySlug: r.company_slug,
        country: r.country,
        roleCategory: r.role_category,
        locationType: r.location_type,
        employmentType: r.employment_type,
        firstSeenAt: r.first_seen_at,
      }));
    } catch (error) {
      console.warn("D1 facet query failed; using the local snapshot.", error);
    }
  }
  return (await getLocalSnapshot()).jobs
    .filter((job) => job.status === "open")
    .map((job) => ({
      companySlug: job.companySlug,
      country: job.country,
      roleCategory: job.roleCategory,
      locationType: job.locationType,
      employmentType: job.employmentType,
      firstSeenAt: job.firstSeenAt,
    }));
}

function tally(
  rows: FacetJobRow[],
  key: keyof FacetJobRow,
  skip: string[] = [],
): FacetCount[] {
  const skipSet = new Set(skip);
  const counts = new Map<string, number>();
  for (const row of rows) {
    const value = row[key];
    if (!value || skipSet.has(value)) continue;
    counts.set(value, (counts.get(value) || 0) + 1);
  }
  return [...counts]
    .map(([value, count]) => ({ value, count }))
    .sort((a, b) => b.count - a.count || a.value.localeCompare(b.value));
}

/** Data for the navbar Markets/Browse dropdowns. */
export interface JobFacets extends NavFacets {
  workplaces: FacetCount[];
  employmentTypes: FacetCount[];
  dates: FacetCount[];
}

/** Counts exclude their own group, so users can add alternatives within a group. */
export async function getJobFacets(query: JobQuery = {}): Promise<JobFacets> {
  const db = await getD1();
  const snapshot = db ? null : await getLocalSnapshot();
  async function group(key: "category" | "country" | "locationType" | "employmentType", column: string, field: keyof NormalizedJob): Promise<FacetCount[]> {
    const remaining = { ...query, [key]: undefined };
    let rows: FacetCount[];
    if (db) {
      const { conditions, params } = jobConditions(remaining);
      const result = await db.prepare(`SELECT j.${column} AS value, COUNT(*) AS count FROM jobs j WHERE ${conditions.join(" AND ")} AND j.${column} != 'Unknown' AND j.${column} != '' GROUP BY j.${column} ORDER BY count DESC, value`).bind(...params).all<FacetCount>();
      rows = result.results;
    } else {
      const counts = new Map<string, number>();
      for (const job of filterLocalJobs(snapshot!, remaining)) {
        const value = job[field];
        if (typeof value === "string" && value && value !== "Unknown") counts.set(value, (counts.get(value) || 0) + 1);
      }
      rows = [...counts].map(([value, count]) => ({ value, count })).sort((a, b) => b.count - a.count || a.value.localeCompare(b.value));
    }
    for (const value of selectedValues(query[key])) if (!rows.some(row => row.value === value)) rows.push({ value, count: 0 });
    return rows;
  }
  const [countries, categories, workplaces, employmentTypes, dates] = await Promise.all([
    group("country", "country", "country"), group("category", "role_category", "roleCategory"),
    group("locationType", "location_type", "locationType"), group("employmentType", "employment_type", "employmentType"),
    Promise.all(["1", "3", "7", "14", "30"].map(async value => {
      const remaining = { ...query, date: value };
      if (!db) return { value, count: filterLocalJobs(snapshot!, remaining).length };
      const { conditions, params } = jobConditions(remaining);
      const row = await db.prepare(`SELECT COUNT(*) AS total FROM jobs j WHERE ${conditions.join(" AND ")}`).bind(...params).first<{ total: number }>();
      return { value, count: Number(row?.total || 0) };
    })),
  ]);
  return { countries, categories, workplaces, employmentTypes, dates };
}

export async function getNavFacets(): Promise<NavFacets> {
  return navFacetsFrom(await getOpenJobFacetRows());
}

function navFacetsFrom(rows: FacetJobRow[]): NavFacets {
  return { countries: tally(rows, "country", ["Unspecified"]).slice(0, 6), categories: tally(rows, "roleCategory").slice(0, 8) };
}

/** Live numbers and link groups for the site footer. */
export interface FooterData {
  openRoles: number;
  hiringCompanies: number;
  newToday: number;
  newThisWeek: number;
  lastScannedAt: string;
  /** Minutes since the last completed scan, or null before the first scan. */
  scanAgeMinutes: number | null;
  categories: FacetCount[];
  countries: FacetCount[];
  workplaces: FacetCount[];
  companies: Array<{ slug: string; name: string; openRoleCount: number }>;
  /** Categories and companies with roles first seen in the last three days. */
  fresh: string[];
  /** What the most recent completed scan found. */
  lastScan: LatestScan | null;
}

export interface LatestScan {
  finishedAt: string;
  newJobs: number;
  newCompanies: number;
  /** Minutes since the scan finished, measured when the page rendered. */
  ageMinutes: number;
  /** "record" comes from the scan log; "estimate" is derived from first-seen times before the first logged scan. */
  source: "record" | "estimate";
}

export interface SiteChrome {
  nav: NavFacets;
  footer: FooterData;
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** The raw reads behind the header menus and footer, kept between requests. */
interface ChromeSource {
  rows: FacetJobRow[];
  companyNames: Map<string, string>;
  lastScannedAt: string;
  scanRun: ScanRunSummary | null;
}

/** Ask D1 whether anything changed at most once a minute per worker instance. */
const CHROME_CHECK_MS = 60_000;
/** Rebuild at least this often, so changes the version probe cannot see still land. */
const CHROME_MAX_AGE_MS = 15 * 60_000;
let chromeCache: { version: string; source: ChromeSource; builtAt: number; checkedAt: number } | null = null;

/** Drops the cached menu and footer data, e.g. after an admin edit. */
export function forgetSiteChrome() {
  chromeCache = null;
}

/** The newest `scan_runs` row: one primary-key lookup. */
async function getLatestScanRun(): Promise<ScanRunSummary | null> {
  const db = await getD1();
  if (!db) return (await getLocalSnapshot()).lastScan ?? null;
  const row = await db
    .prepare("SELECT finished_at, new_jobs, new_companies, closed_jobs, reopened_jobs, companies_scanned, failed_companies FROM scan_runs ORDER BY id DESC LIMIT 1")
    .first<{ finished_at: string; new_jobs: number; new_companies: number; closed_jobs: number; reopened_jobs: number; companies_scanned: number; failed_companies: number }>();
  return row
    ? { finishedAt: row.finished_at, newJobs: row.new_jobs, newCompanies: row.new_companies, closedJobs: row.closed_jobs, reopenedJobs: row.reopened_jobs, companiesScanned: row.companies_scanned, failedCompanies: row.failed_companies }
    : null;
}

async function loadChromeSource(): Promise<ChromeSource> {
  const [rows, companies, lastScannedAt, scanRun] = await Promise.all([
    getOpenJobFacetRows(),
    getCompanies(),
    getSnapshotGeneratedAt().catch(() => ""),
    getLatestScanRun().catch(() => null),
  ]);
  return { rows, companyNames: new Map(companies.map((company) => [company.slug, company.name])), lastScannedAt, scanRun };
}

/** How long one scan run can take; jobs first seen within it count as found by that scan. */
const SCAN_WINDOW_MS = 60 * 60 * 1000;

/**
 * Before the scanner has logged a run, estimate the latest scan's finds from
 * open roles first seen in the hour before it finished. No extra reads.
 */
function estimateLatestScan(rows: FacetJobRow[], lastScannedAt: string): LatestScan | null {
  const finished = Date.parse(lastScannedAt);
  if (!Number.isFinite(finished)) return null;
  const firstSeenByCompany = new Map<string, number>();
  let newJobs = 0;
  for (const row of rows) {
    const seen = Date.parse(row.firstSeenAt);
    if (finished - seen <= SCAN_WINDOW_MS && seen <= finished + 60_000) newJobs++;
    firstSeenByCompany.set(row.companySlug, Math.min(seen, firstSeenByCompany.get(row.companySlug) ?? Infinity));
  }
  const newCompanies = [...firstSeenByCompany.values()].filter((seen) => finished - seen <= SCAN_WINDOW_MS).length;
  return { finishedAt: lastScannedAt, newJobs, newCompanies, ageMinutes: 0, source: "estimate" };
}

/**
 * A one-row probe that changes whenever a scan finishes or an admin edits
 * content. Both columns are indexed, so each MAX reads a single index entry.
 */
async function chromeVersion(db: D1Database): Promise<string> {
  const row = await db
    .prepare("SELECT (SELECT MAX(last_scanned_at) FROM companies) AS scanned, (SELECT MAX(updated_at) FROM content_overrides) AS edited")
    .first<{ scanned: string | null; edited: string | null }>();
  return `${row?.scanned || ""}|${row?.edited || ""}`;
}

/**
 * Every page renders the menus and footer, so their reads are cached in the
 * worker instance and rebuilt only when the data version moves. Only settled
 * plain data is shared between requests; Workers forbid sharing in-flight I/O.
 */
async function getChromeSource(): Promise<ChromeSource> {
  const db = await getD1();
  if (!db) return loadChromeSource();
  const now = Date.now();
  const cached = chromeCache;
  if (cached && now - cached.checkedAt < CHROME_CHECK_MS) return cached.source;
  const version = await chromeVersion(db).catch(() => "");
  if (cached && version && version === cached.version && now - cached.builtAt < CHROME_MAX_AGE_MS) {
    cached.checkedAt = now;
    return cached.source;
  }
  const source = await loadChromeSource();
  chromeCache = { version, source, builtAt: now, checkedAt: now };
  return source;
}

function withAge(scan: LatestScan | null, now: number): LatestScan | null {
  const finished = scan ? Date.parse(scan.finishedAt) : Number.NaN;
  return scan && Number.isFinite(finished) ? { ...scan, ageMinutes: Math.max(0, Math.round((now - finished) / 60000)) } : null;
}

/** One pass over open roles feeds both the header menus and the footer. */
export async function getSiteChrome(): Promise<SiteChrome> {
  const { rows, companyNames, lastScannedAt, scanRun } = await getChromeSource();
  const now = Date.now();
  const since = (days: number) => rows.filter((row) => now - Date.parse(row.firstSeenAt) < days * DAY_MS);
  const recent = since(3);
  // Rank by live open roles rather than the stored count, which only moves on a scan.
  const hiring = tally(rows, "companySlug").filter((row) => companyNames.has(row.value));
  return {
    nav: navFacetsFrom(rows),
    footer: {
      openRoles: rows.length,
      hiringCompanies: hiring.length,
      newToday: since(1).length,
      newThisWeek: since(7).length,
      lastScannedAt,
      scanAgeMinutes: Number.isFinite(Date.parse(lastScannedAt)) ? Math.max(0, Math.round((now - Date.parse(lastScannedAt)) / 60000)) : null,
      categories: tally(rows, "roleCategory").slice(0, 8),
      countries: tally(rows, "country", ["Unspecified"]).slice(0, 8),
      workplaces: tally(rows, "locationType", ["Unknown"]),
      companies: hiring.slice(0, 8).map(({ value, count }) => ({ slug: value, name: companyNames.get(value) || value, openRoleCount: count })),
      fresh: [...new Set([...recent.map((row) => row.roleCategory), ...recent.map((row) => row.companySlug)])],
      lastScan: withAge(
        scanRun
          ? { finishedAt: scanRun.finishedAt, newJobs: scanRun.newJobs, newCompanies: scanRun.newCompanies, ageMinutes: 0, source: "record" }
          : estimateLatestScan(rows, lastScannedAt),
        now,
      ),
    },
  };
}

export interface DirectoryCompany extends CompanyRecord {
  countries: string[];
  categories: string[];
  locationTypes: string[];
  hasRemote: boolean;
  hasInternship: boolean;
}

export interface DirectoryFacets {
  countries: FacetCount[];
  categories: FacetCount[];
  remoteCompanies: number;
  internshipCompanies: number;
  total: number;
}

/** Companies (with derived facets) + sidebar facet counts for /companies. */
export async function getCompanyDirectory(): Promise<{
  companies: DirectoryCompany[];
  facets: DirectoryFacets;
}> {
  const [companies, rows] = await Promise.all([
    getCompanies(),
    getOpenJobFacetRows(),
  ]);
  const bySlug = new Map<
    string,
    { countries: Set<string>; categories: Set<string>; locationTypes: Set<string>; remote: boolean; intern: boolean }
  >();
  for (const row of rows) {
    let entry = bySlug.get(row.companySlug);
    if (!entry) {
      entry = { countries: new Set(), categories: new Set(), locationTypes: new Set(), remote: false, intern: false };
      bySlug.set(row.companySlug, entry);
    }
    if (row.country && row.country !== "Unspecified") entry.countries.add(row.country);
    if (row.roleCategory) entry.categories.add(row.roleCategory);
    if (row.locationType !== "Unknown") entry.locationTypes.add(row.locationType);
    if (row.locationType === "Remote") entry.remote = true;
    if (row.employmentType === "Internship") entry.intern = true;
  }
  const directory: DirectoryCompany[] = companies
    .filter((company) => company.openRoleCount > 0)
    .map((company) => {
      const entry = bySlug.get(company.slug);
      return {
        ...company,
        countries: [...(entry?.countries ?? [])],
        categories: [...(entry?.categories ?? [])],
        locationTypes: [...(entry?.locationTypes ?? [])],
        hasRemote: entry?.remote ?? false,
        hasInternship: entry?.intern ?? false,
      };
    });

  const countryCounts = new Map<string, number>();
  const categoryCounts = new Map<string, number>();
  for (const company of directory) {
    for (const value of company.countries)
      countryCounts.set(value, (countryCounts.get(value) || 0) + 1);
    for (const value of company.categories)
      categoryCounts.set(value, (categoryCounts.get(value) || 0) + 1);
  }
  const toSorted = (map: Map<string, number>): FacetCount[] =>
    [...map]
      .map(([value, count]) => ({ value, count }))
      .sort((a, b) => b.count - a.count || a.value.localeCompare(b.value));

  return {
    companies: directory,
    facets: {
      countries: toSorted(countryCounts),
      categories: toSorted(categoryCounts),
      remoteCompanies: directory.filter((company) => company.hasRemote).length,
      internshipCompanies: directory.filter((company) => company.hasInternship).length,
      total: directory.length,
    },
  };
}

/** Lightweight job rows for the private admin workspace (all statuses, no descriptions). */
export type AdminJobRow = Pick<NormalizedJob,
  "id" | "externalId" | "companySlug" | "companyName" | "title" | "provider" | "department" | "roleCategory" | "family" | "specialization" |
  "locationRaw" | "locationType" | "country" | "employmentType" | "experience" | "salary" | "applyUrl" |
  "publishedAt" | "firstSeenAt" | "lastSeenAt" | "closedAt" | "status">;

export async function getAdminJobs(): Promise<AdminJobRow[]> {
  const db = await getD1();
  if (db) {
    const result = await db.prepare(`SELECT id, external_id, company_slug, company_name, title, provider, department, role_category, family, specialization,
      location_raw, location_type, country, employment_type, experience, salary, apply_url, published_at, first_seen_at, last_seen_at, closed_at, status
      FROM jobs ORDER BY first_seen_at DESC, id ASC LIMIT 20000`).all<D1JobRow>();
    return result.results.map((row) => {
      const job = toJob({ ...row, description: "", description_snippet: "", source_key: "", job_url: "" });
      return adminRow(job);
    });
  }
  return (await getLocalSnapshot()).jobs
    .map(adminRow)
    .sort((a, b) => b.firstSeenAt.localeCompare(a.firstSeenAt) || a.id.localeCompare(b.id));
}

function adminRow(job: NormalizedJob): AdminJobRow {
  const { id, externalId, companySlug, companyName, title, provider, department, roleCategory, family, specialization, locationRaw, locationType, country,
    employmentType, experience, salary, applyUrl, publishedAt, firstSeenAt, lastSeenAt, closedAt, status } = job;
  return { id, externalId, companySlug, companyName, title, provider, department, roleCategory, family, specialization, locationRaw, locationType, country,
    employmentType, experience, salary, applyUrl, publishedAt, firstSeenAt, lastSeenAt, closedAt, status };
}
