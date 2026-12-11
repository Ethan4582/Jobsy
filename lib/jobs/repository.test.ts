import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { JobSnapshot, NormalizedJob } from "./types";
import type { DatabaseSync } from "node:sqlite";
import { testD1 } from "@/lib/db/testing";

const { readFile, context } = vi.hoisted(() => ({ readFile: vi.fn(), context: vi.fn() }));
vi.mock("node:fs/promises", () => ({ readFile }));
vi.mock("@opennextjs/cloudflare", () => ({ getCloudflareContext: context }));
import { getRecentJobs, getRelatedJobs, queryJobs } from "./repository";

const jobs = Array.from({ length: 103 }, (_, index) => ({
  id: `job-${index}`, companySlug: index < 55 ? "large" : `company-${index % 7}`,
  companyName: "Example", status: "open", title: "Engineer", department: "Engineering",
  roleCategory: index % 2 ? "Frontend" : "Backend", country: "India",
  locationType: "Remote", employmentType: "Full-time", descriptionSnippet: "Example role",
  firstSeenAt: index < 55 ? "2026-12-06T10:00:00Z" : "2026-12-05T10:00:00Z",
})) as NormalizedJob[];

beforeEach(() => {
  vi.stubEnv("NODE_ENV", "development");
  readFile.mockResolvedValue(JSON.stringify({ version: 1, generatedAt: "2026-12-06", companies: [], jobs } satisfies JobSnapshot));
});
afterEach(() => { vi.unstubAllEnvs(); vi.clearAllMocks(); });

describe("job retrieval", () => {
  it("mixes all hiring companies before paginating and retains every job exactly once", async () => {
    const pages = await Promise.all([1, 2, 3, 4].map(page => queryJobs({ page })));
    expect(pages[0].total).toBe(103);
    expect(pages[0].pageCount).toBe(4);
    expect(new Set(pages[0].jobs.slice(0, 8).map(job => job.companySlug)).size).toBe(8);
    expect(new Set(pages.flatMap(page => page.jobs.map(job => job.id))).size).toBe(103);
    expect(pages.flatMap(page => page.jobs)).toHaveLength(103);
    expect(await getRecentJobs(30)).toEqual(pages[0].jobs);
  });
  it("applies combined filters before company mixing and pagination", async () => {
    const result = await queryJobs({ company: "large", category: "Backend", country: "India", locationType: "Remote", q: "Engineer", limit: 10, page: 2 });
    expect(result.total).toBe(28);
    expect(result.jobs).toHaveLength(10);
    expect(result.jobs.every(job => job.companySlug === "large" && job.roleCategory === "Backend")).toBe(true);
    expect((await queryJobs({ q: "no-match" })).jobs).toEqual([]);
  });
});

it("supports multiple selections within each group while combining groups", async () => {
  const result = await queryJobs({ category: ["Backend", "Frontend"], country: ["India", "United States"], locationType: ["Remote", "Hybrid"], employmentType: ["Full-time", "Contract"], limit: 50 });
  expect(result.total).toBe(103);
  expect(result.jobs).toHaveLength(50);
  expect((await queryJobs({ category: ["Design", "Sales"] })).total).toBe(0);
});

it("binds selections as parameters, so quotes in a filter value cannot break out of the query", async () => {
  vi.stubEnv("NODE_ENV", "production");
  const { binding, sqlite } = testD1();
  seed(sqlite);
  const queries: string[] = [];
  context.mockResolvedValue({ env: { DB: { ...binding, prepare: (query: string) => { queries.push(query); return binding.prepare(query); } } } });
  const result = await queryJobs({ category: ["Backend", "x' OR 1=1 --"], locationType: ["Remote", "Hybrid"], limit: 10 });
  expect(result.jobs.map((job) => job.id).sort()).toEqual(["a1", "i1"]);
  expect(queries.join("\n")).not.toContain("OR 1=1");
  expect(queries.some((query) => /"role_category" in \(\?, \?\)/.test(query))).toBe(true);
});

it("excludes the source company before selecting similar jobs and caps each company", async () => {
  const result = await getRelatedJobs(jobs[0]);
  expect(result.relatedJobs).toHaveLength(8);
  expect(result.relatedJobs.every(job => job.companySlug !== jobs[0].companySlug)).toBe(true);
  for (const slug of new Set(result.relatedJobs.map(job => job.companySlug))) {
    expect(result.relatedJobs.filter(job => job.companySlug === slug).length).toBeLessThanOrEqual(3);
  }
  expect(result.companyJobs.every(job => job.id !== jobs[0].id && job.companySlug === jobs[0].companySlug)).toBe(true);
});

it("recomputes facet counts against other groups without limiting them to the current page", async () => {
  const { getJobFacets } = await import("./repository");
  const facets = await getJobFacets({ company: "large", category: ["Backend"], locationType: ["Remote"] });
  expect(facets.categories.find(row => row.value === "Backend")?.count).toBe(28);
  expect(facets.categories.find(row => row.value === "Frontend")?.count).toBe(27);
  expect(facets.workplaces).toEqual([{ value: "Remote", count: 28 }]);
  expect(facets.countries).toEqual([{ value: "India", count: 28 }]);
  expect(facets.employmentTypes).toEqual([{ value: "Full-time", count: 28 }]);
  const empty = await getJobFacets({ company: "missing", country: ["India"] });
  expect(empty.countries).toEqual([{ value: "India", count: 0 }]);
});

describe("site chrome", () => {
  const open = (id: string, companySlug: string, status: "open" | "closed" = "open") => ({ ...jobs[0], id, companySlug, status }) as NormalizedJob;

  it("ranks footer companies by live open roles, not the stored count", async () => {
    const { getSiteChrome } = await import("./repository");
    readFile.mockResolvedValue(JSON.stringify({
      version: 1,
      generatedAt: "2026-12-06",
      companies: [
        { slug: "alpha", name: "Alpha", openRoleCount: 40 },
        { slug: "beta", name: "Beta", openRoleCount: 1 },
        { slug: "gamma", name: "Gamma", openRoleCount: 9 },
      ],
      jobs: [open("a1", "alpha"), open("a2", "alpha", "closed"), open("b1", "beta"), open("b2", "beta"), open("b3", "beta"), open("g1", "gamma"), open("g2", "gamma"), open("x1", "unlisted")],
    }));
    const { footer } = await getSiteChrome();
    expect(footer.companies.map(({ slug, openRoleCount }) => [slug, openRoleCount])).toEqual([["beta", 3], ["gamma", 2], ["alpha", 1]]);
    expect(footer.hiringCompanies).toBe(3);
    expect(footer.openRoles).toBe(7);
  });

  it("reports the latest scan from the snapshot's scan log", async () => {
    const { getSiteChrome } = await import("./repository");
    readFile.mockResolvedValue(JSON.stringify({
      version: 1, generatedAt: "2026-12-06T10:00:00Z", companies: [{ slug: "large", name: "Large", openRoleCount: 1 }], jobs: [open("l1", "large")],
      lastScan: { finishedAt: "2026-12-06T10:00:00Z", newJobs: 12, newCompanies: 2, closedJobs: 3, reopenedJobs: 0, companiesScanned: 40, failedCompanies: 1 },
    }));
    expect((await getSiteChrome()).footer.lastScan).toMatchObject({ finishedAt: "2026-12-06T10:00:00Z", newJobs: 12, newCompanies: 2, source: "record" });
  });

  it("reuses cached reads until the data version changes", async () => {
    const { forgetSiteChrome, getSiteChrome } = await import("./repository");
    forgetSiteChrome();
    vi.stubEnv("NODE_ENV", "production");
    vi.useFakeTimers({ now: new Date("2026-12-11T10:00:00Z") });
    const { binding, sqlite } = testD1();
    seed(sqlite);
    const reads: string[] = [];
    const counting = { ...binding, prepare: (query: string) => { reads.push(query); return binding.prepare(query); } } as D1Database;
    context.mockResolvedValue({ env: { DB: counting } });
    try {
      await getSiteChrome();
      expect(reads.length).toBeGreaterThan(1);
      reads.length = 0;

      await getSiteChrome();
      expect(reads).toEqual([]);

      vi.advanceTimersByTime(61_000);
      await getSiteChrome();
      expect(reads).toHaveLength(1);
      reads.length = 0;

      sqlite.exec("UPDATE companies SET last_scanned_at = '2026-12-11T10:01:00Z'");
      sqlite.exec("INSERT INTO scan_runs (finished_at, new_jobs, new_companies) VALUES ('2026-12-11T10:01:00Z', 4, 1)");
      vi.advanceTimersByTime(61_000);
      const { footer } = await getSiteChrome();
      expect(reads.length).toBeGreaterThan(1);
      expect(footer.lastScannedAt).toBe("2026-12-11T10:01:00Z");
      expect(footer.lastScan).toMatchObject({ newJobs: 4, newCompanies: 1, source: "record" });
    } finally {
      vi.useRealTimers();
      forgetSiteChrome();
    }
  });
});

it("fills similar jobs from wider matches and the same company when few others exist", async () => {
  const few = [
    ...Array.from({ length: 6 }, (_, index) => ({ ...jobs[0], id: `own-${index}`, companySlug: "own", roleCategory: "Backend" })),
    { ...jobs[0], id: "other-1", companySlug: "other", roleCategory: "Frontend" },
  ] as NormalizedJob[];
  readFile.mockResolvedValue(JSON.stringify({ version: 1, generatedAt: "2026-12-06", companies: [], jobs: few } satisfies JobSnapshot));
  const { relatedJobs } = await getRelatedJobs(few[0]);
  expect(relatedJobs[0].id).toBe("other-1");
  expect(relatedJobs).toHaveLength(4);
  expect(relatedJobs.some(job => job.id === few[0].id)).toBe(false);
});

/** Two companies and six open roles (plus one closed) in a real migrated database. */
function seed(sqlite: DatabaseSync) {
  sqlite.exec(`INSERT INTO companies (slug, name, careers_url, canonical_careers_url, provider, last_scanned_at, open_role_count, profile_json) VALUES
    ('acme', 'Acme', 'https://acme.dev/careers', 'https://acme.dev/careers', 'greenhouse', '2026-12-11T09:00:00Z', 4, '{"tagline":"Rockets"}'),
    ('initech', 'Initech', 'https://initech.dev/jobs', 'https://initech.dev/jobs', 'lever', '2026-12-11T09:00:00Z', 2, '{}')`);
  const job = (id: string, company: string, title: string, category: string, country: string, status = "open") =>
    `('${id}', '${company}:${id}', '${id}', 'greenhouse', '${company}', '${company === "acme" ? "Acme" : "Initech"}', '${title}', '${category}', '${country}', 'Remote', 'Full-time', 'https://${company}.dev/${id}', 'https://${company}.dev/${id}/apply', '2026-12-1${id.length % 2}T08:00:00Z', '2026-12-11T08:00:00Z', '${status}')`;
  sqlite.exec(`INSERT INTO jobs (id, source_key, external_id, provider, company_slug, company_name, title, role_category, country, location_type, employment_type, job_url, apply_url, first_seen_at, last_seen_at, status) VALUES
    ${[job("a1", "acme", "Backend Engineer", "Backend", "India"), job("a2", "acme", "Platform Engineer", "Platform / Infra", "India"), job("a3", "acme", "Frontend Engineer", "Frontend", "United States"),
       job("a4", "acme", "Data Engineer", "Data", "India"), job("a5", "acme", "Old Role", "Backend", "India", "closed"),
       job("i1", "initech", "Senior Backend Engineer", "Backend", "United States"), job("i2", "initech", "Designer", "Design", "Portugal")].join(",\n")}`);
}

describe("queries against D1", () => {
  beforeEach(() => {
    vi.stubEnv("NODE_ENV", "production");
    const { binding, sqlite } = testD1();
    seed(sqlite);
    context.mockResolvedValue({ env: { DB: binding } });
  });

  it("pages open roles, interleaving companies, and searches titles through the full-text index", async () => {
    const page = await queryJobs({ limit: 10 });
    expect(page.total).toBe(6);
    expect(page.jobs.map((job) => job.companySlug).slice(0, 2).sort()).toEqual(["acme", "initech"]);
    expect(page.jobs.every((job) => job.status === "open")).toBe(true);
    const search = await queryJobs({ q: "backend" });
    expect(search.jobs.map((job) => job.id).sort()).toEqual(["a1", "i1"]);
    const filtered = await queryJobs({ category: ["Backend", "Frontend"], country: ["India"] });
    expect(filtered.jobs.map((job) => job.id)).toEqual(["a1"]);
  });

  it("counts facets within the other filters and looks records up by key", async () => {
    const { getCompanyBySlug, getCompanyLocations, getJobById, getJobByCompanyAndExternalId, getJobFacets } = await import("./repository");
    const facets = await getJobFacets({ country: ["India"] });
    expect(facets.categories.find((row) => row.value === "Backend")?.count).toBe(1);
    expect(facets.countries.find((row) => row.value === "India")?.count).toBe(3);
    expect((await getCompanyBySlug("acme"))?.profile?.tagline).toBe("Rockets");
    expect(await getCompanyBySlug("missing")).toBeNull();
    expect(await getCompanyLocations("acme")).toEqual(["India", "United States"]);
    expect((await getJobById("i1"))?.title).toBe("Senior Backend Engineer");
    expect((await getJobByCompanyAndExternalId("acme", "a3"))?.roleCategory).toBe("Frontend");
  });

  it("fills similar jobs across companies", async () => {
    const a1 = (await queryJobs({ q: "Backend Engineer", company: "acme" })).jobs[0];
    const { relatedJobs } = await getRelatedJobs(a1);
    expect(relatedJobs[0].id).toBe("i1");
    expect(relatedJobs.map((job) => job.id)).not.toContain("a1");
    expect(relatedJobs.length).toBeGreaterThanOrEqual(4);
  });
});
