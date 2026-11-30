import * as cheerio from "cheerio";
import { fetchText } from "@/lib/jobs/http";
import { stripHtml } from "@/lib/jobs/normalize";
import type { CompanySource, Provider, ProviderJob, ScanResult } from "@/lib/jobs/types";
import { scanAshby } from "@/lib/jobs/providers/ashby";
import { scanGreenhouse } from "@/lib/jobs/providers/greenhouse";
import { scanKeka } from "@/lib/jobs/providers/keka";
import { scanLever } from "@/lib/jobs/providers/lever";
import { scanGem } from "@/lib/jobs/providers/gem";

interface JsonLdJob {
  "@type"?: string | string[];
  identifier?: string | { value?: string };
  title?: string;
  description?: string;
  datePosted?: string;
  employmentType?: string | string[];
  url?: string;
  jobLocationType?: string;
  hiringOrganization?: { name?: string };
  jobLocation?: Array<{ address?: { addressLocality?: string; addressRegion?: string; addressCountry?: string } }> | { address?: { addressLocality?: string; addressRegion?: string; addressCountry?: string } };
}

export function detectEmbeddedProvider(html: string): { provider: Provider; url: string } | null {
  const decoded = html.replace(/&quot;/g, '"').replace(/\\\//g, "/");
  const patterns: Array<{ provider: Provider; regex: RegExp }> = [
    { provider: "gem", regex: /https?:\/\/jobs\.gem\.com\/([a-z0-9_-]+)/i },
    { provider: "ashby", regex: /https?:\/\/jobs\.ashbyhq\.com\/([a-z0-9_-]+)/i },
    { provider: "greenhouse", regex: /https?:\/\/(?:job-boards\.greenhouse\.io|boards\.greenhouse\.io)\/([a-z0-9_-]+)/i },
    { provider: "lever", regex: /https?:\/\/jobs\.lever\.co\/([a-z0-9_-]+)/i },
    { provider: "keka", regex: /https?:\/\/[a-z0-9_-]+\.keka\.com\/careers\/?/i },
  ];

  for (const pattern of patterns) {
    const match = decoded.match(pattern.regex);
    if (match) return { provider: pattern.provider, url: match[0].replace(/\/embed.*$/i, "") };
  }
  return null;
}

function isJobPosting(item: JsonLdJob): boolean {
  const type = item["@type"];
  return Array.isArray(type) ? type.includes("JobPosting") : type === "JobPosting";
}

function locationFromJsonLd(job: JsonLdJob): { location: string; country: string } {
  const locations = Array.isArray(job.jobLocation) ? job.jobLocation : job.jobLocation ? [job.jobLocation] : [];
  const location = locations
    .map((entry) => [entry.address?.addressLocality, entry.address?.addressRegion, entry.address?.addressCountry].filter(Boolean).join(", "))
    .filter(Boolean)
    .join(" · ");
  const country = locations.map((entry) => entry.address?.addressCountry).filter(Boolean).join(", ");
  return { location: location || (job.jobLocationType === "TELECOMMUTE" ? "Remote" : ""), country };
}

function extractJsonLdJobs(html: string, pageUrl: string): ProviderJob[] {
  const $ = cheerio.load(html);
  const jobs: ProviderJob[] = [];

  $("script[type='application/ld+json']").each((_, node) => {
    try {
      const parsed = JSON.parse($(node).text()) as JsonLdJob | JsonLdJob[] | { "@graph"?: JsonLdJob[] };
      const items = Array.isArray(parsed) ? parsed : "@graph" in parsed && parsed["@graph"] ? parsed["@graph"] : [parsed as JsonLdJob];
      for (const item of items) {
        if (!isJobPosting(item) || !item.title) continue;
        const { location, country } = locationFromJsonLd(item);
        const externalId = typeof item.identifier === "string" ? item.identifier : item.identifier?.value || item.url || item.title;
        jobs.push({
          externalId,
          title: item.title,
          department: "",
          location,
          country,
          employmentType: Array.isArray(item.employmentType) ? item.employmentType.join(", ") : item.employmentType || "",
          workplaceType: jobWorkplaceType(item),
          descriptionHtml: item.description || "",
          descriptionText: stripHtml(item.description || ""),
          jobUrl: item.url ? new URL(item.url, pageUrl).toString() : pageUrl,
          publishedAt: item.datePosted || "",
        });
      }
    } catch {
      // Invalid analytics or non-JSON script blocks are intentionally ignored.
    }
  });
  return jobs;
}

function jobWorkplaceType(job: JsonLdJob): string {
  return job.jobLocationType === "TELECOMMUTE" ? "Remote" : "";
}

export async function scanExternal(company: CompanySource): Promise<ScanResult> {
  const html = await fetchText(company.careersUrl);
  const embedded = detectEmbeddedProvider(html);
  if (embedded?.provider === "gem") return scanGem(company, embedded.url);
  if (embedded?.provider === "ashby") return scanAshby(company, embedded.url);
  if (embedded?.provider === "greenhouse") return scanGreenhouse(company, embedded.url);
  if (embedded?.provider === "lever") return scanLever(company, embedded.url);
  if (embedded?.provider === "keka") return scanKeka(company, embedded.url);

  const jobs = extractJsonLdJobs(html, company.careersUrl);
  return {
    company,
    provider: "external",
    canonicalCareersUrl: company.careersUrl,
    jobs,
    warning: jobs.length === 0 ? "No embedded ATS or server-rendered JobPosting data was found." : undefined,
  };
}
