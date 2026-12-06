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
