import { scanCompany } from "@/lib/jobs/providers";
import { descriptionMarkdown } from "@/lib/jobs/markdown";
import type { JobSnapshot } from "@/lib/jobs/types";

// Refresh description content only; never add/close jobs or change reviewed metadata.
const path = "data/jobs.local.json";
const original = await Bun.file(path).text();
const snapshot = JSON.parse(original) as JobSnapshot;
await Bun.write(`data/jobs.before-full-descriptions-${Date.now()}.json`, original);
let refreshed = 0;
let unavailable = 0;
const selectedCompany = process.argv.find(arg => arg.startsWith("--company="))?.slice("--company=".length);
const companies = snapshot.companies.filter(company => (!selectedCompany || company.slug === selectedCompany) && snapshot.jobs.some(job => job.companySlug === company.slug && job.status === "open"));
for (const company of companies) {
  try {
    const result = await scanCompany(company);
    const byId = new Map(result.jobs.map(job => [String(job.externalId), job]));
    for (const job of snapshot.jobs.filter(job => job.companySlug === company.slug && job.status === "open")) {
      const source = byId.get(job.externalId);
      const description = source ? descriptionMarkdown(source.descriptionHtml || source.descriptionText || "", source.jobUrl) : "";
      if (!description) { unavailable++; continue; }
      job.description = description;
      refreshed++;
    }
  } catch (error) {
    unavailable += snapshot.jobs.filter(job => job.companySlug === company.slug && job.status === "open").length;
    console.warn(`Description refresh failed for ${company.slug}:`, error instanceof Error ? error.message : error);
  }
}
await Bun.write(path, JSON.stringify(snapshot, null, 2));
console.log(`Refreshed ${refreshed} descriptions; ${unavailable} unavailable (prior content retained). Jobs, statuses, dates and reviewed metadata preserved.`);
