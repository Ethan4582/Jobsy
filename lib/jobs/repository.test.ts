import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { JobSnapshot, NormalizedJob } from "./types";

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

it("binds multiple selections as parameterized IN clauses in D1", async () => {
  vi.stubEnv("NODE_ENV", "production");
  const all = vi.fn().mockResolvedValue({ results: [] });
  const first = vi.fn().mockResolvedValue({ total: 0 });
  const bind = vi.fn().mockReturnValue({ all, first });
  const prepare = vi.fn().mockReturnValue({ bind });
  context.mockResolvedValue({ env: { DB: { prepare } } });
  await queryJobs({ category: ["Backend", "Frontend"], locationType: ["Remote", "Hybrid"] });
  expect(prepare.mock.calls[0][0]).toContain("j.role_category IN (?, ?)");
  expect(prepare.mock.calls[0][0]).toContain("j.location_type IN (?, ?)");
  expect(bind.mock.calls[0]).toEqual(["Backend", "Frontend", "Remote", "Hybrid"]);
});

it("excludes the source company before selecting similar jobs and caps each company", async () => {
  const result = await getRelatedJobs(jobs[0]);
  expect(result.relatedJobs).toHaveLength(6);
  expect(result.relatedJobs.every(job => job.companySlug !== jobs[0].companySlug)).toBe(true);
  for (const slug of new Set(result.relatedJobs.map(job => job.companySlug))) {
    expect(result.relatedJobs.filter(job => job.companySlug === slug).length).toBeLessThanOrEqual(2);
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
    let version = "2026-12-11T09:00:00Z";
    const reads: string[] = [];
    const statement = (sql: string) => ({
      bind: () => statement(sql),
      all: async () => {
        reads.push(sql.startsWith("SELECT * FROM companies") ? "companies" : "jobs");
        return { results: sql.startsWith("SELECT * FROM companies") ? [{ slug: "alpha", name: "Alpha", open_role_count: 1 }] : [{ company_slug: "alpha", country: "India", role_category: "Backend", location_type: "Remote", employment_type: "Full-time", first_seen_at: "2026-12-11T08:00:00Z" }] };
      },
      first: async () => {
        if (sql.includes("FROM scan_runs")) {
          reads.push("scan-run");
          return { finished_at: version, new_jobs: 4, new_companies: 1, closed_jobs: 0, reopened_jobs: 0, companies_scanned: 2, failed_companies: 0 };
        }
        reads.push(sql.includes("AS scanned") ? "version" : "scan-time");
        return sql.includes("AS scanned") ? { scanned: version, edited: null } : { generated_at: version };
      },
    });
    context.mockResolvedValue({ env: { DB: { prepare: statement } } });
    try {
      await getSiteChrome();
      expect(reads.filter((read) => read !== "version").sort()).toEqual(["companies", "jobs", "scan-run", "scan-time"]);
      reads.length = 0;

      await getSiteChrome();
      expect(reads).toEqual([]);

      vi.advanceTimersByTime(61_000);
      await getSiteChrome();
      expect(reads).toEqual(["version"]);
      reads.length = 0;

      version = "2026-12-11T10:01:00Z";
      vi.advanceTimersByTime(61_000);
      const { footer } = await getSiteChrome();
      expect(reads.sort()).toEqual(["companies", "jobs", "scan-run", "scan-time", "version"]);
      expect(footer.lastScannedAt).toBe(version);
      expect(footer.lastScan).toMatchObject({ finishedAt: version, newJobs: 4, newCompanies: 1, source: "record" });
    } finally {
      vi.useRealTimers();
      forgetSiteChrome();
    }
  });
});
