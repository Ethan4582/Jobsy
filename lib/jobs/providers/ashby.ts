import { load } from "cheerio";
import { z } from "zod";
import { fetchJson, fetchText } from "@/lib/jobs/http";
import { httpUrl } from "@/lib/jobs/company-metadata";
import type { CompanySource, ProviderJob, ScanResult } from "@/lib/jobs/types";

const addressSchema = z.object({ addressCountry: z.string().nullish() }).passthrough();
const ashbySchema = z.object({ jobs: z.array(z.object({
  id: z.string().min(1), title: z.string().min(1), jobUrl: z.url(),
  department: z.string().nullish(), team: z.string().nullish(), employmentType: z.string().nullish(),
  location: z.string().nullish(), publishedAt: z.string().nullish(), isListed: z.boolean().nullish(),
  isRemote: z.boolean().nullish(), workplaceType: z.string().nullish(), applyUrl: z.string().nullish(),
  descriptionHtml: z.string().nullish(), descriptionPlain: z.string().nullish(),
  address: z.object({ postalAddress: addressSchema.nullish() }).nullish(),
  secondaryLocations: z.array(z.object({ location: z.string().nullish(), address: addressSchema.nullish() })).nullish(),
  shouldDisplayCompensationOnJobPostings: z.boolean().nullish(),
  compensation: z.object({ compensationTierSummary: z.string().nullish(), scrapeableCompensationSalarySummary: z.string().nullish(), compensationTiers: z.array(z.object({ tierSummary: z.string().nullish() })).nullish() }).nullish(),
})) });

export function getAshbyBoardName(url: string): string {
  const parsed = new URL(url);
  if (parsed.hostname !== "jobs.ashbyhq.com") throw new Error("Expected an official Ashby board URL.");
  return parsed.pathname.split("/").filter(Boolean)[0] || "";
}
function host(value: string): string { try { return new URL(value).hostname.replace(/^www\./, "").toLowerCase(); } catch { return ""; } }

/** ATS identity must agree with the configured website before accepting its branding. */
export function ashbyEmployerMetadata(html: string, pageUrl: string, company: CompanySource): { logoUrl?: string; websiteUrl?: string; warning?: string } {
  const $ = load(html);
  let found: { logoUrl?: string; websiteUrl?: string; warning?: string } = {};
  function visit(value: unknown) {
    if (!value || typeof value !== "object") return;
    if (Array.isArray(value)) { value.forEach(visit); return; }
    const item = value as Record<string, unknown>;
    if (item.hiringOrganization && typeof item.hiringOrganization === "object") {
      const org = item.hiringOrganization as Record<string, unknown>;
      const websiteUrl = httpUrl(org.sameAs || org.url, pageUrl);
      if (websiteUrl && company.websiteUrl && host(websiteUrl) !== host(company.websiteUrl)) {
        found = { warning: "Ashby employer website differs from the configured company website; branding was not overwritten." };
      } else if (websiteUrl && host(websiteUrl)) {
        const logo = typeof org.logo === "object" && org.logo ? (org.logo as Record<string, unknown>).url : org.logo;
        found = { websiteUrl, logoUrl: httpUrl(logo, pageUrl) || undefined };
      }
    }
    if (item["@graph"]) visit(item["@graph"]);
  }
  $('script[type="application/ld+json"]').each((_, element) => { try { visit(JSON.parse($(element).text())); } catch { /* Optional branding cannot fail the board. */ } });
  return found;
}

export async function scanAshby(company: CompanySource, canonicalUrl = company.careersUrl): Promise<ScanResult> {
  const board = getAshbyBoardName(canonicalUrl);
  if (!board) throw new Error(`Could not determine Ashby board from ${canonicalUrl}`);
  const payload = ashbySchema.parse(await fetchJson<unknown>(`https://api.ashbyhq.com/posting-api/job-board/${encodeURIComponent(board)}?includeCompensation=true`));
  const jobs: ProviderJob[] = payload.jobs.filter(job => job.isListed !== false).map(job => {
    const locations = [job.location, ...(job.secondaryLocations || []).map(item => item.location)].filter((value): value is string => Boolean(value));
    const countries = [job.address?.postalAddress?.addressCountry, ...(job.secondaryLocations || []).map(item => item.address?.addressCountry)].filter((value): value is string => Boolean(value));
    const compensation = job.shouldDisplayCompensationOnJobPostings === false ? "" : job.compensation?.compensationTierSummary || job.compensation?.scrapeableCompensationSalarySummary || job.compensation?.compensationTiers?.map(tier => tier.tierSummary).filter(Boolean).join(" • ") || "";
    return { externalId: job.id, title: job.title, department: job.department || job.team || "", location: [...new Set(locations)].join(" • "), country: [...new Set(countries)].join(", "), employmentType: job.employmentType || "", workplaceType: job.workplaceType || (job.isRemote ? "Remote" : ""), salary: compensation, descriptionHtml: job.descriptionHtml || "", descriptionText: job.descriptionPlain || "", jobUrl: job.jobUrl, applyUrl: job.jobUrl, publishedAt: job.publishedAt || "" };
  });
  let resolvedCompany = company;
  let warning: string | undefined;
  const sample = jobs[0];
  if (sample && new URL(sample.jobUrl).hostname === "jobs.ashbyhq.com") {
    try {
      const branding = ashbyEmployerMetadata(await fetchText(sample.jobUrl), sample.jobUrl, company);
      warning = branding.warning;
      if (branding.logoUrl && company.profile?.logoSource !== "manual") resolvedCompany = { ...company, profile: { ...company.profile, logoUrl: branding.logoUrl, logoSource: "ats", logoSourceUrl: sample.jobUrl } };
    } catch { warning = "Jobs loaded; Ashby employer branding could not be refreshed."; }
  }
  return { company: resolvedCompany, provider: "ashby", canonicalCareersUrl: `https://jobs.ashbyhq.com/${board}`, jobs, warning };
}
