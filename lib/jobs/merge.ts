import { isSoftwareRole, normalizeProviderJob } from "@/lib/jobs/normalize";
import type { CompanySource, JobSnapshot, NormalizedJob, ScanResult } from "@/lib/jobs/types";

export interface ScanFailure {
  company: CompanySource;
  error: string;
}

export function mergeSnapshot(
  previous: JobSnapshot,
  requestedCompanies: CompanySource[],
  successes: ScanResult[],
  failures: ScanFailure[],
  now: string,
): JobSnapshot {
  const previousJobs = new Map(previous.jobs.map((job) => [job.sourceKey, job]));
  const scannedSlugs = new Set(requestedCompanies.map((company) => company.slug));
  const successfulSlugs = new Set(successes.map((result) => result.company.slug));
  const nextJobs: NormalizedJob[] = previous.jobs.filter(
    (job) => !successfulSlugs.has(job.companySlug) || job.status === "closed",
  );
  const nextCompanies = new Map(previous.companies.map((company) => [company.slug, company]));

  for (const result of successes) {
    const uniqueJobs = [...new Map(result.jobs.map((job) => [job.externalId, job])).values()];
    const normalized = uniqueJobs
      .filter((job) => isSoftwareRole(job.title, job.department))
      .map((job) =>
        normalizeProviderJob(
          result.company,
          result.provider,
          job,
          now,
          previousJobs.get(`${result.provider}:${result.company.slug}:${job.externalId}`),
        ),
      );
    const openKeys = new Set(normalized.map((job) => job.sourceKey));
    for (let index = nextJobs.length - 1; index >= 0; index--) {
      if (openKeys.has(nextJobs[index].sourceKey)) nextJobs.splice(index, 1);
    }
    const newlyClosed = previous.jobs
      .filter(
        (job) =>
          job.companySlug === result.company.slug &&
          job.status === "open" &&
          !openKeys.has(job.sourceKey),
      )
      .map((job) => ({ ...job, status: "closed" as const, closedAt: now }));

    nextJobs.push(...normalized, ...newlyClosed);
    nextCompanies.set(result.company.slug, {
      ...result.company,
      profile: { ...previous.companies.find((company) => company.slug === result.company.slug)?.profile, ...result.company.profile },
      provider: result.provider,
      canonicalCareersUrl: result.canonicalCareersUrl,
      scanStatus: normalized.length > 0 ? "ok" : "empty",
      scanMessage: result.warning || (normalized.length > 0 ? "" : "No V1 software roles found."),
      lastScannedAt: now,
      openRoleCount: normalized.length,
    });
  }

  for (const failure of failures) {
    const prior = nextCompanies.get(failure.company.slug);
    nextCompanies.set(failure.company.slug, {
      ...failure.company,
      profile: { ...prior?.profile, ...failure.company.profile },
      provider: failure.company.provider || prior?.provider || "external",
      canonicalCareersUrl: prior?.canonicalCareersUrl || failure.company.careersUrl,
      scanStatus: "failed",
      scanMessage: failure.error,
      lastScannedAt: now,
      openRoleCount:
        prior?.openRoleCount ||
        previous.jobs.filter(
          (job) => job.companySlug === failure.company.slug && job.status === "open",
        ).length,
    });
  }

  for (const company of requestedCompanies) {
    if (!nextCompanies.has(company.slug)) {
      nextCompanies.set(company.slug, {
        ...company,
        provider: company.provider || "external",
        canonicalCareersUrl: company.careersUrl,
        scanStatus: "empty",
        scanMessage: "Not scanned yet.",
        lastScannedAt: "",
        openRoleCount: 0,
      });
    }
  }

  const cutoff = new Date(now).getTime() - 30 * 24 * 60 * 60 * 1000;
  const jobs = nextJobs
    .filter(
      (job) =>
        job.status === "open" ||
        !job.closedAt ||
        new Date(job.closedAt).getTime() >= cutoff,
    )
    .sort((a, b) => {
      return b.firstSeenAt.localeCompare(a.firstSeenAt) || a.id.localeCompare(b.id);
    });

  for (const [slug, company] of nextCompanies) {
    if (!scannedSlugs.has(slug)) continue;
    company.openRoleCount = jobs.filter(
      (job) => job.companySlug === slug && job.status === "open",
    ).length;
  }

  return {
    version: 1,
    generatedAt: now,
    companies: [...nextCompanies.values()].sort((a, b) => a.name.localeCompare(b.name)),
    jobs,
  };
}
