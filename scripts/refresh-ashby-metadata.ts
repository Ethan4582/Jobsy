import { scanAshby } from "@/lib/jobs/providers/ashby";
import { normalizeProviderJob } from "@/lib/jobs/normalize";
import type { CompanySource, JobSnapshot } from "@/lib/jobs/types";
const path = "data/jobs.local.json";
const original = await Bun.file(path).text();
const snapshot = JSON.parse(original) as JobSnapshot;
const sources = await Bun.file("data/companies.json").json() as CompanySource[];
const stamp = Date.now();
await Bun.write(`data/jobs.before-ashby-metadata-${stamp}.json`, original);
await Bun.write(`data/companies.before-ashby-metadata-${stamp}.json`, JSON.stringify(sources));
let refreshed = 0;
let compensation = 0;
for (const company of snapshot.companies.filter(item => item.provider === "ashby" && item.openRoleCount > 0)) {
  try {
    const result = await scanAshby(company);
    const byId = new Map(result.jobs.map(item => [item.externalId, item]));
    for (const job of snapshot.jobs.filter(item => item.companySlug === company.slug && item.status === "open")) {
      const raw = byId.get(job.externalId);
      if (!raw) continue; // This metadata refresh never closes or adds jobs.
      const normalized = normalizeProviderJob(company, "ashby", raw, job.lastSeenAt, job);
      Object.assign(job, { title: normalized.title, department: normalized.department, locationRaw: normalized.locationRaw, locationType: normalized.locationType, country: normalized.country, employmentType: normalized.employmentType, salary: normalized.salary || job.salary, experience: normalized.experience || job.experience, description: normalized.description || job.description, descriptionSnippet: normalized.descriptionSnippet, applyUrl: raw.jobUrl, jobUrl: raw.jobUrl, publishedAt: normalized.publishedAt || job.publishedAt });
      refreshed++;
      if (job.salary) compensation++;
    }
    company.profile = { ...company.profile, ...result.company.profile };
    const source = sources.find(item => item.slug === company.slug);
    if (source) source.profile = { ...source.profile, ...company.profile };
    console.log(`${company.slug}: metadata refreshed${result.warning ? ` (${result.warning})` : ""}`);
  } catch (error) { console.warn(`${company.slug}: prior records preserved`, error instanceof Error ? error.message : error); }
}
await Bun.write(path, JSON.stringify(snapshot, null, 2));
await Bun.write("data/companies.json", JSON.stringify(sources, null, 2));
console.log(`Refreshed ${refreshed} existing Ashby jobs; ${compensation} have source-backed compensation. Inventory and scan dates preserved. No AI used.`);
