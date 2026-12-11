import type { JobSnapshot, ScanRunSummary } from "@/lib/jobs/types";

function sqlNumber(value: number) {
  return String(Math.max(0, Math.trunc(Number.isFinite(value) ? value : 0)));
}

/**
 * Totals for a finished scan. A job is new when its source key was not in the
 * previous snapshot; a company is new when it is scanned for the first time.
 */
export function summarizeScan(
  previous: JobSnapshot,
  next: JobSnapshot,
  finishedAt: string,
  totals: { closed: number; reopened: number; scanned: number; failed: number },
): ScanRunSummary {
  const knownJobs = new Set(previous.jobs.map((job) => job.sourceKey));
  const knownCompanies = new Set(previous.companies.map((company) => company.slug));
  return {
    finishedAt,
    newJobs: next.jobs.filter((job) => !knownJobs.has(job.sourceKey)).length,
    newCompanies: next.companies.filter((company) => !knownCompanies.has(company.slug)).length,
    closedJobs: totals.closed,
    reopenedJobs: totals.reopened,
    companiesScanned: totals.scanned,
    failedCompanies: totals.failed,
  };
}

/** The `scan_runs` insert that records a summary alongside the D1 sync. */
export function scanRunSql(summary: ScanRunSummary): string {
  const finishedAt = `'${summary.finishedAt.replaceAll("'", "''")}'`;
  return `INSERT INTO scan_runs (finished_at, new_jobs, new_companies, closed_jobs, reopened_jobs, companies_scanned, failed_companies) VALUES (${finishedAt}, ${[
    summary.newJobs, summary.newCompanies, summary.closedJobs, summary.reopenedJobs, summary.companiesScanned, summary.failedCompanies,
  ].map(sqlNumber).join(", ")});`;
}
