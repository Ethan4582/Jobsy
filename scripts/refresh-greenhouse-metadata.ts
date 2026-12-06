import { scanGreenhouse } from "@/lib/jobs/providers/greenhouse";
import { normalizeProviderJob } from "@/lib/jobs/normalize";
import type { JobSnapshot } from "@/lib/jobs/types";
const path = "data/jobs.local.json";
const original = await Bun.file(path).text();
const snapshot = JSON.parse(original) as JobSnapshot;
await Bun.write(`data/jobs.before-greenhouse-metadata-${Date.now()}.json`, original);
let refreshed = 0;
let salaries = 0;
for (const company of snapshot.companies.filter(c => c.provider === "greenhouse" && c.openRoleCount > 0)) {
  try {
    const result = await scanGreenhouse(company, company.canonicalCareersUrl || company.careersUrl);
    const byId = new Map(result.jobs.map(job => [job.externalId, job]));
    let count = 0;
    for (const job of snapshot.jobs.filter(j => j.companySlug === company.slug && j.status === "open")) {
      const raw = byId.get(job.externalId);
      if (!raw) continue; // A metadata refresh never adds/closes jobs or alters scan dates.
      const normalized = normalizeProviderJob(company, "greenhouse", raw, job.lastSeenAt, job);
      if (normalized.salary) { job.salary = normalized.salary; salaries++; }
      job.description = normalized.description || job.description;
      job.descriptionSnippet = normalized.descriptionSnippet || job.descriptionSnippet;
      count++; refreshed++;
    }
    console.log(`${company.slug}: ${count} existing jobs refreshed`);
  } catch (error) { console.warn(`${company.slug}: previous records preserved`, error instanceof Error ? error.message : error); }
}
await Bun.write(path, JSON.stringify(snapshot, null, 2));
console.log(`Refreshed ${refreshed} Greenhouse jobs; ${salaries} have salary metadata. Inventory and scan dates preserved. No AI used.`);
