import { fetchJson } from "@/lib/jobs/http";
import type { CompanySource, ProviderJob, ScanResult } from "@/lib/jobs/types";

interface LeverJob {
  id: string;
  text: string;
  hostedUrl: string;
  applyUrl?: string;
  createdAt?: number;
  description?: string;
  descriptionPlain?: string;
  additional?: string;
  additionalPlain?: string;
  lists?: Array<{ text: string; content: string }>;
  categories?: {
    commitment?: string;
    department?: string;
    location?: string;
    team?: string;
    workplaceType?: string;
  };
  salaryRange?: {
    min?: number;
    max?: number;
    currency?: string;
    interval?: string;
  };
}

export function getLeverSiteName(url: string): string {
  return new URL(url).pathname.split("/").filter(Boolean)[0] || "";
}

function formatSalary(range?: LeverJob["salaryRange"]): string {
  if (!range?.min && !range?.max) return "";
  const formatter = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
  const values = [range.min, range.max].filter((value): value is number => typeof value === "number");
  const amount = values.map((value) => formatter.format(value)).join("–");
  return `${range.currency || ""} ${amount}${range.interval ? ` / ${range.interval}` : ""}`.trim();
}

export async function scanLever(company: CompanySource, canonicalUrl = company.careersUrl): Promise<ScanResult> {
  const site = getLeverSiteName(canonicalUrl);
  if (!site) throw new Error(`Could not determine Lever site from ${canonicalUrl}`);

  const endpoint = `https://api.lever.co/v0/postings/${encodeURIComponent(site)}?mode=json`;
  const payload = await fetchJson<LeverJob[]>(endpoint);
  const jobs: ProviderJob[] = payload.map((job) => ({
    externalId: job.id,
    title: job.text,
    department: job.categories?.department || job.categories?.team || "",
    location: job.categories?.location || "",
    employmentType: job.categories?.commitment || "",
    workplaceType: job.categories?.workplaceType || "",
    salary: formatSalary(job.salaryRange),
    descriptionHtml: [job.description || job.descriptionPlain, ...(job.lists || []).map(list => `<h2>${list.text}</h2><ul>${list.content}</ul>`), job.additional || job.additionalPlain].filter(Boolean).join("\n"),
    descriptionText: [job.descriptionPlain, job.additionalPlain].filter(Boolean).join("\n"),
    jobUrl: job.hostedUrl,
    applyUrl: job.applyUrl || job.hostedUrl,
    publishedAt: job.createdAt ? new Date(job.createdAt).toISOString() : "",
  }));

  return {
    company,
    provider: "lever",
    canonicalCareersUrl: `https://jobs.lever.co/${site}`,
    jobs,
  };
}
