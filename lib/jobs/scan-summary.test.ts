import { describe, expect, it } from "vitest";
import { scanRunSql, summarizeScan } from "./scan-summary";
import type { CompanyRecord, JobSnapshot, NormalizedJob } from "./types";

const company = (slug: string) => ({ slug, name: slug }) as CompanyRecord;
const job = (sourceKey: string) => ({ sourceKey }) as NormalizedJob;
const snapshot = (companies: string[], jobs: string[]): JobSnapshot => ({ version: 1, generatedAt: "", companies: companies.map(company), jobs: jobs.map(job) });

describe("scan summary", () => {
  it("counts jobs and companies the previous snapshot had never seen", () => {
    const summary = summarizeScan(snapshot(["a"], ["a:1", "a:2"]), snapshot(["a", "b", "c"], ["a:1", "a:2", "a:3", "b:1"]), "2026-12-11T09:00:00.000Z", { closed: 1, reopened: 0, scanned: 3, failed: 1 });
    expect(summary).toEqual({ finishedAt: "2026-12-11T09:00:00.000Z", newJobs: 2, newCompanies: 2, closedJobs: 1, reopenedJobs: 0, companiesScanned: 3, failedCompanies: 1 });
  });

  it("writes a safe insert for the scan_runs table", () => {
    const sql = scanRunSql({ finishedAt: "2026-12-11T09:00:00.000Z", newJobs: 4, newCompanies: 1, closedJobs: 2, reopenedJobs: 0, companiesScanned: 12, failedCompanies: Number.NaN });
    expect(sql).toBe("INSERT INTO scan_runs (finished_at, new_jobs, new_companies, closed_jobs, reopened_jobs, companies_scanned, failed_companies) VALUES ('2026-12-11T09:00:00.000Z', 4, 1, 2, 0, 12, 0);");
  });
});
