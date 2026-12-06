import type { NormalizedJob } from "./types";

function stableScore(value: string): number {
  let hash = 2166136261;
  for (const character of value) {
    hash ^= character.charCodeAt(0);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/**
 * Keeps newer calendar days ahead of older ones, then rotates companies inside
 * each day. The seed makes the order varied but stable for a given day/scan.
 */
export function diversifyRecentJobs(
  jobs: NormalizedJob[],
  limit: number,
  seed: string,
): NormalizedJob[] {
  const dayBuckets = new Map<string, NormalizedJob[]>();

  for (const job of jobs) {
    if (job.status !== "open") continue;
    const day = job.firstSeenAt.slice(0, 10) || "unknown";
    const bucket = dayBuckets.get(day) || [];
    bucket.push(job);
    dayBuckets.set(day, bucket);
  }

  const result: NormalizedJob[] = [];
  const days = [...dayBuckets.keys()].sort((a, b) => b.localeCompare(a));

  for (const day of days) {
    const companies = new Map<string, NormalizedJob[]>();
    for (const job of dayBuckets.get(day) || []) {
      const companyJobs = companies.get(job.companySlug) || [];
      companyJobs.push(job);
      companies.set(job.companySlug, companyJobs);
    }
    for (const companyJobs of companies.values()) {
      companyJobs.sort(
        (a, b) =>
          b.firstSeenAt.localeCompare(a.firstSeenAt) || a.id.localeCompare(b.id),
      );
    }

    const companyOrder = [...companies.keys()].sort(
      (a, b) =>
        stableScore(`${seed}:${day}:${a}`) - stableScore(`${seed}:${day}:${b}`) ||
        a.localeCompare(b),
    );
    let round = 0;
    let added = true;

    while (added && result.length < limit) {
      added = false;
      for (const company of companyOrder) {
        const job = companies.get(company)?.[round];
        if (!job) continue;
        result.push(job);
        added = true;
        if (result.length === limit) break;
      }
      round += 1;
    }

    if (result.length === limit) break;
  }

  return result;
}
