import type { NormalizedJob } from "./types";

/** A repeatable daily shuffle avoids moving records between pagination requests. */
export function companyOrderKey(slug: string, seed: number): string {
  const offset = seed % slug.length;
  return (slug + slug).slice(offset, offset + slug.length);
}

export function diversifyRecentJobs(jobs: NormalizedJob[], limit: number, seed: string): NormalizedJob[] {
  const companies = new Map<string, NormalizedJob[]>();
  for (const job of jobs) {
    if (job.status !== "open") continue;
    const bucket = companies.get(job.companySlug) || [];
    bucket.push(job);
    companies.set(job.companySlug, bucket);
  }
  for (const bucket of companies.values()) {
    bucket.sort((a, b) => b.firstSeenAt.localeCompare(a.firstSeenAt) || a.id.localeCompare(b.id));
  }
  const numericSeed = Number(seed.replaceAll("-", "")) || 0;
  const order = [...companies.keys()].sort((a, b) => {
    const left = companyOrderKey(a, numericSeed);
    const right = companyOrderKey(b, numericSeed);
    return (left < right ? -1 : left > right ? 1 : 0) || (a < b ? -1 : a > b ? 1 : 0);
  });
  const result: NormalizedJob[] = [];
  for (let round = 0; result.length < limit; round++) {
    let added = false;
    for (const slug of order) {
      const job = companies.get(slug)?.[round];
      if (!job) continue;
      result.push(job);
      added = true;
      if (result.length === limit) break;
    }
    if (!added) break;
  }
  return result;
}
