import type {
  CompanyRecord,
  JobSnapshot,
  NormalizedJob,
  ScanDelta,
  ScanDeltaChange,
} from "@/lib/jobs/types";

function stableCompany(company: CompanyRecord): CompanyRecord {
  return { ...company, lastScannedAt: "" };
}

function stableJob(job: NormalizedJob): NormalizedJob {
  return { ...job, lastSeenAt: "" };
}

function changed(previous: unknown, next: unknown): boolean {
  return JSON.stringify(previous) !== JSON.stringify(next);
}

export function buildScanDelta(
  previous: JobSnapshot,
  next: JobSnapshot,
  requestedSlugs: Set<string>,
): ScanDelta {
  const previousCompanies = new Map(
    previous.companies.map((company) => [company.slug, company]),
  );
  const companies: ScanDelta["companies"] = [];

  for (const company of next.companies) {
    if (!requestedSlugs.has(company.slug)) continue;
    const prior = previousCompanies.get(company.slug);
    if (!prior) companies.push({ change: "new", record: company });
    else if (changed(stableCompany(prior), stableCompany(company))) {
      companies.push({ change: "changed", record: company });
    }
  }

  const previousJobs = new Map(
    previous.jobs.map((job) => [job.sourceKey, job]),
  );
  const jobs: ScanDelta["jobs"] = [];
  const counts: Record<ScanDeltaChange, number> = {
    new: 0,
    changed: 0,
    reopened: 0,
    closed: 0,
  };

  for (const job of next.jobs) {
    if (!requestedSlugs.has(job.companySlug)) continue;
    const prior = previousJobs.get(job.sourceKey);
    let change: ScanDeltaChange | undefined;
    if (!prior) change = "new";
    else if (prior.status === "closed" && job.status === "open")
      change = "reopened";
    else if (prior.status === "open" && job.status === "closed")
      change = "closed";
    else if (changed(stableJob(prior), stableJob(job)))
      change = "changed";
    if (!change) continue;
    counts[change] += 1;
    jobs.push({ change, record: job });
  }

  return {
    version: 1,
    scanId: crypto.randomUUID(),
    generatedAt: next.generatedAt,
    summary: { companies: companies.length, jobs: counts },
    companies,
    jobs,
  };
}
