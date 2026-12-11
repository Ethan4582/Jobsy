import { matchesFilter, selectedValues } from "@/lib/jobs/filters";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { diversifyRecentJobs } from "@/lib/jobs/diversify";
import type { CompanyRecord, JobQuery, JobQueryResult, JobSnapshot, NormalizedJob, ScanRunSummary } from "@/lib/jobs/types";
import { applyOverrides } from "@/lib/jobs/overrides";
import { readLocalOverrides } from "@/lib/admin/store";
import { and, asc, count, desc, eq, getTableColumns, inArray, max, ne, sql, type SQL } from "drizzle-orm";
import { database, type Database } from "@/lib/db/client";
import { companies as companyTable, contentOverrides, jobs as jobTable, scanRuns } from "@/lib/db/schema";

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

type JobRow = typeof jobTable.$inferSelect;
type CompanyRow = typeof companyTable.$inferSelect;

function toJob(row: JobRow): NormalizedJob {
  const { sourceKey, externalId, provider, companySlug, companyName, title, department, roleCategory, family, specialization, locationRaw, locationType, country, employmentType, experience, salary, description, descriptionSnippet, jobUrl, applyUrl, publishedAt, firstSeenAt, lastSeenAt, closedAt, status, enrichmentJson } = row;
  return {
    id: row.id, sourceKey, externalId, provider: provider as NormalizedJob["provider"], companySlug, companyName, title, department,
    roleCategory: roleCategory as NormalizedJob["roleCategory"], family: family as NormalizedJob["family"], specialization,
    locationRaw, locationType: locationType as NormalizedJob["locationType"], country, employmentType: employmentType as NormalizedJob["employmentType"],
    experience, salary, description, descriptionSnippet, jobUrl, applyUrl, publishedAt, firstSeenAt, lastSeenAt, closedAt,
    status: status as NormalizedJob["status"],
    enrichment: enrichmentJson && enrichmentJson !== "{}" ? JSON.parse(enrichmentJson) : undefined,
  };
}

function toCompany(row: CompanyRow): CompanyRecord {
  return {
    slug: row.slug, name: row.name, careersUrl: row.careersUrl, canonicalCareersUrl: row.canonicalCareersUrl,
    websiteUrl: row.websiteUrl, linkedinUrl: row.linkedinUrl, provider: row.provider as CompanyRecord["provider"],
    scanStatus: row.scanStatus as CompanyRecord["scanStatus"], scanMessage: row.scanMessage, lastScannedAt: row.lastScannedAt,
    openRoleCount: row.openRoleCount, profile: row.profileJson ? JSON.parse(row.profileJson) : {},
  };
}

async function getD1(): Promise<Database | null> {
  // `next dev` intentionally reads the bundled snapshot so `bun run scan`
  // refreshes the UI without requiring Cloudflare credentials or a local D1.
  if (process.env.NODE_ENV === "development") return null;
  try {
    const context = await getCloudflareContext({ async: true });
    return context.env.DB ? database(context.env.DB) : null;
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

type FacetColumn = typeof jobTable.country | typeof jobTable.roleCategory | typeof jobTable.locationType | typeof jobTable.employmentType;

/** Filters for open roles matching a query; the same set drives the feed and its facets. */
function jobConditions(query: JobQuery): SQL[] {
  const conditions: SQL[] = [eq(jobTable.status, "open")];
  if (query.q?.trim()) conditions.push(sql`${jobTable}.rowid IN (SELECT rowid FROM jobs_fts WHERE jobs_fts MATCH ${ftsQuery(query.q)})`);
  if (query.family) conditions.push(eq(jobTable.family, query.family));
  if (query.specialization) conditions.push(eq(jobTable.specialization, query.specialization));
  const anyOf = (column: FacetColumn, values: string[]) => { if (values.length) conditions.push(inArray(column, values)); };
  anyOf(jobTable.roleCategory, selectedValues(query.category));
  anyOf(jobTable.locationType, selectedValues(query.locationType));
  anyOf(jobTable.country, selectedValues(query.country));
  anyOf(jobTable.employmentType, selectedValues(query.employmentType));
  if (query.company) conditions.push(eq(jobTable.companySlug, query.company));
  if (query.excludeCompany) conditions.push(ne(jobTable.companySlug, query.excludeCompany));
  if (query.excludeId) conditions.push(ne(jobTable.id, query.excludeId));
  const days = Number(query.date || 0);
  if (days > 0) conditions.push(sql`julianday(${jobTable.firstSeenAt}) >= julianday('now', ${`-${days} days`})`);
  return conditions;
}

export async function queryJobs(query: JobQuery = {}): Promise<JobQueryResult> {
  const page = Number.isFinite(query.page) ? Math.max(1, Math.floor(query.page!)) : 1;
  const limit = Number.isFinite(query.limit) ? Math.min(50, Math.max(1, Math.floor(query.limit!))) : 30;
  const seed = new Date().toISOString().slice(0, 10);
  const numericSeed = Number(seed.replaceAll("-", ""));
  const db = await getD1();

  if (db) {
    try {
      const where = and(...jobConditions(query));
      const [countRow] = await db.select({ total: count() }).from(jobTable).where(where);
      // Interleave companies: rank each company's roles by freshness, then take
      // rank 1 from every company (in a daily-rotating order) before any rank 2.
      const ranked = db.select({
        ...getTableColumns(jobTable),
        companyRank: sql<number>`ROW_NUMBER() OVER (PARTITION BY ${jobTable.companySlug} ORDER BY ${jobTable.firstSeenAt} DESC, ${jobTable.id} ASC)`.as("company_rank"),
      }).from(jobTable).where(where).as("ranked");
      const rows = await db.select().from(ranked)
        .orderBy(sql`${ranked.companyRank}`, sql`substr(${ranked.companySlug} || ${ranked.companySlug}, (${numericSeed} % length(${ranked.companySlug})) + 1, length(${ranked.companySlug}))`, ranked.companySlug)
        .limit(limit).offset((page - 1) * limit);
      const result = { results: rows.map((row) => { const { companyRank, ...job } = row; void companyRank; return job; }) };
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
      const [row] = await db.select().from(jobTable).where(eq(jobTable.id, id)).limit(1);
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
      const rows = await db.select().from(companyTable).orderBy(desc(companyTable.openRoleCount), asc(companyTable.name)).limit(500);
      return rows.map(toCompany);
    } catch (error) {
      console.warn("D1 company query failed; using the local snapshot.", error);
    }
  }
  return [...(await getLocalSnapshot()).companies].sort((a, b) => b.openRoleCount - a.openRoleCount || a.name.localeCompare(b.name));
}

export async function getJobByCompanyAndExternalId(company: string, externalId: string): Promise<NormalizedJob | null> {
  const db = await getD1();
  if (db) {
    const [row] = await db.select().from(jobTable).where(and(eq(jobTable.companySlug, company), eq(jobTable.externalId, externalId))).limit(1);
    return row ? toJob(row) : null;
  }
  return (await getLocalSnapshot()).jobs.find((job) => job.companySlug === company && job.externalId === externalId) || null;
}

/** Just the named companies, by primary key; avoids loading the directory for a few logos. */
export async function getCompaniesBySlugs(slugs: string[]): Promise<CompanyRecord[]> {
  const wanted = [...new Set(slugs)].filter(Boolean);
  if (!wanted.length) return [];
  const db = await getD1();
  if (db) {
    try {
      return (await db.select().from(companyTable).where(inArray(companyTable.slug, wanted))).map(toCompany);
    } catch (error) {
      console.warn("D1 company lookup failed; using the local snapshot.", error);
    }
  }
  const set = new Set(wanted);
  return (await getLocalSnapshot()).companies.filter((company) => set.has(company.slug));
}

/** One company by its slug: a primary-key lookup rather than loading the directory. */
export async function getCompanyBySlug(slug: string): Promise<CompanyRecord | null> {
  const db = await getD1();
  if (db) {
    try {
      const [row] = await db.select().from(companyTable).where(eq(companyTable.slug, slug)).limit(1);
      return row ? toCompany(row) : null;
    } catch (error) {
      console.warn("D1 company lookup failed; using the local snapshot.", error);
    }
  }
  return (await getLocalSnapshot()).companies.find((company) => company.slug === slug) || null;
}

export async function getCompanyLocations(slug: string): Promise<string[]> {
  const db = await getD1();
  if (db) {
    const rows = await db.selectDistinct({ country: jobTable.country }).from(jobTable)
      .where(and(eq(jobTable.companySlug, slug), eq(jobTable.status, "open"), ne(jobTable.country, "Unspecified"), ne(jobTable.country, "")))
      .orderBy(jobTable.country);
    return rows.map(row => row.country);
  }
  const snapshot = await getLocalSnapshot();
  return [...new Set(snapshot.jobs.filter(job => job.companySlug === slug && job.status === "open" && job.country && job.country !== "Unspecified").map(job => job.country))].sort();
}

/** How many similar roles the job page shows, and how many may come from one company. */
const RELATED_LIMIT = 8;
const RELATED_PER_COMPANY = 3;

/**
 * Similar roles for a job page, widest net last: same specialisation, same
 * family, same category, then the freshest open roles. Other companies come
 * first; the same company only fills remaining slots.
 */
export async function getRelatedJobs(job: NormalizedJob): Promise<{ companyJobs: NormalizedJob[]; relatedJobs: NormalizedJob[] }> {
  const [companyResult, specificResult, familyResult, categoryResult, freshResult] = await Promise.all([
    queryJobs({ company: job.companySlug, excludeId: job.id, limit: 10 }),
    job.specialization ? queryJobs({ specialization: job.specialization, excludeId: job.id, limit: 40 }) : Promise.resolve({ jobs: [] }),
    job.family ? queryJobs({ family: job.family, excludeId: job.id, limit: 40 }) : Promise.resolve({ jobs: [] }),
    queryJobs({ category: job.roleCategory, excludeId: job.id, limit: 40 }),
    queryJobs({ excludeId: job.id, limit: 40 }),
  ]);
  const ranked = [specificResult.jobs, familyResult.jobs, categoryResult.jobs, freshResult.jobs].flat();
  const counts = new Map<string, number>();
  const seen = new Set<string>([job.id]);
  const relatedJobs: NormalizedJob[] = [];
  const take = (allowSameCompany: boolean) => {
    for (const candidate of ranked) {
      if (relatedJobs.length >= RELATED_LIMIT) return;
      const count = counts.get(candidate.companySlug) || 0;
      if (seen.has(candidate.id) || count >= RELATED_PER_COMPANY || (!allowSameCompany && candidate.companySlug === job.companySlug)) continue;
      seen.add(candidate.id);
      counts.set(candidate.companySlug, count + 1);
      relatedJobs.push(candidate);
    }
  };
  take(false);
  take(true);
  return { companyJobs: companyResult.jobs, relatedJobs };
}

export async function getSnapshotGeneratedAt(): Promise<string> {
  const db = await getD1();
  if (db) {
    const [row] = await db.select({ generatedAt: max(companyTable.lastScannedAt) }).from(companyTable);
    return row?.generatedAt || "";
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
      return await db.select({
        companySlug: jobTable.companySlug, country: jobTable.country, roleCategory: jobTable.roleCategory,
        locationType: jobTable.locationType, employmentType: jobTable.employmentType, firstSeenAt: jobTable.firstSeenAt,
      }).from(jobTable).where(eq(jobTable.status, "open"));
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
  async function group(key: "category" | "country" | "locationType" | "employmentType", column: FacetColumn, field: keyof NormalizedJob): Promise<FacetCount[]> {
    const remaining = { ...query, [key]: undefined };
    let rows: FacetCount[];
    if (db) {
      const total = count();
      rows = await db.select({ value: column, count: total }).from(jobTable)
        .where(and(...jobConditions(remaining), ne(column, "Unknown"), ne(column, "")))
        .groupBy(column).orderBy(desc(total), column);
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
    group("country", jobTable.country, "country"), group("category", jobTable.roleCategory, "roleCategory"),
    group("locationType", jobTable.locationType, "locationType"), group("employmentType", jobTable.employmentType, "employmentType"),
    Promise.all(["1", "3", "7", "14", "30"].map(async value => {
      const remaining = { ...query, date: value };
      if (!db) return { value, count: filterLocalJobs(snapshot!, remaining).length };
      const [row] = await db.select({ total: count() }).from(jobTable).where(and(...jobConditions(remaining)));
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
  companies: CompanyRecord[];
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
  const [row] = await db.select().from(scanRuns).orderBy(desc(scanRuns.id)).limit(1);
  if (!row) return null;
  const { id, ...summary } = row;
  void id;
  return summary;
}

async function loadChromeSource(): Promise<ChromeSource> {
  const [rows, companies, lastScannedAt, scanRun] = await Promise.all([
    getOpenJobFacetRows(),
    getCompanies(),
    getSnapshotGeneratedAt().catch(() => ""),
    getLatestScanRun().catch(() => null),
  ]);
  return { rows, companies, companyNames: new Map(companies.map((company) => [company.slug, company.name])), lastScannedAt, scanRun };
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
async function chromeVersion(db: Database): Promise<string> {
  const [row] = await db.select({
    scanned: sql<string | null>`(SELECT ${max(companyTable.lastScannedAt)} FROM ${companyTable})`,
    edited: sql<string | null>`(SELECT ${max(contentOverrides.updatedAt)} FROM ${contentOverrides})`,
  }).from(sql`(SELECT 1)`);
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

/**
 * The company directory for public pages (home, job feed), served from the
 * same per-instance cache as the menus and footer. Admin pages call
 * getCompanies() directly for fresh data.
 */
export async function getPublicCompanies(): Promise<CompanyRecord[]> {
  return (await getChromeSource()).companies;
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
    // Skip the heavy text columns; the admin table never shows them.
    const { description, descriptionSnippet, enrichmentJson, sourceKey, jobUrl, ...listed } = getTableColumns(jobTable);
    void description; void descriptionSnippet; void enrichmentJson; void sourceKey; void jobUrl;
    const rows = await db.select(listed).from(jobTable).orderBy(desc(jobTable.firstSeenAt), asc(jobTable.id)).limit(20000);
    return rows.map((row) => adminRow(toJob({ ...row, description: "", descriptionSnippet: "", enrichmentJson: "{}", sourceKey: "", jobUrl: "" })));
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
