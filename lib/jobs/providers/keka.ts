import { fetchJson, fetchText } from "@/lib/jobs/http";
import type { CompanySource, ProviderJob, ScanResult } from "@/lib/jobs/types";

interface KekaLocation {
  name?: string;
  city?: string;
  state?: string;
  countryCode?: string;
  countryName?: string;
}

interface KekaJob {
  id: number;
  title: string;
  description?: string;
  excerpt?: string;
  departmentName?: string;
  experience?: string | number;
  jobLocations?: KekaLocation[];
  jobType?: number;
  publishedOn?: string;
  salaryRange?: { currency?: string; minimum?: number; maximum?: number };
  salaryRangeFormat?: string;
}

interface KekaConfig {
  identifier: string;
  portalName: string;
  domain: string;
}

export async function resolveKekaConfig(careersUrl: string): Promise<KekaConfig> {
  const baseUrl = careersUrl.endsWith("/") ? careersUrl : `${careersUrl}/`;
  const shell = await fetchText(baseUrl);
  const documentPath = shell.match(/fetch\(['"]([^'"]+careerportal[^'"]+\.html)['"]\)/i)?.[1];
  const source = documentPath ? await fetchText(new URL(documentPath, baseUrl).toString()) : shell;
  const identifier =
    source.match(/identifier:\s*['"]([^'"]+)['"]/i)?.[1] ||
    source.match(/\/ats\/documents\/([a-f0-9-]{36})\//i)?.[1];
  const portalName = source.match(/portalName:\s*['"]([^'"]+)['"]/i)?.[1] || "default";
  const domain = source.match(/domain:\s*['"]([^'"]+)['"]/i)?.[1] || baseUrl;

  if (!identifier) throw new Error(`Could not find the Keka organization identifier at ${careersUrl}`);
  return { identifier, portalName, domain };
}

function formatKekaSalary(job: KekaJob): string {
  const range = job.salaryRange;
  if (!range || (!range.minimum && !range.maximum)) return "";
  const values = [range.minimum, range.maximum].filter((value): value is number => typeof value === "number" && value > 0);
  return `${range.currency || ""} ${values.map((value) => new Intl.NumberFormat("en-IN").format(value)).join("–")}`.trim();
}

export async function scanKeka(company: CompanySource, canonicalUrl = company.careersUrl): Promise<ScanResult> {
  const config = await resolveKekaConfig(canonicalUrl);
  const endpoint = new URL(`api/embedjobs/${config.portalName}/active/${config.identifier}`, config.domain).toString();
  const payload = await fetchJson<KekaJob[]>(endpoint);
  const domain = config.domain.endsWith("/") ? config.domain : `${config.domain}/`;
  const jobs: ProviderJob[] = payload.map((job) => ({
    externalId: String(job.id),
    title: job.title,
    department: job.departmentName || "",
    location: job.jobLocations?.map((location) => location.name || location.city).filter(Boolean).join(", ") || "",
    country: job.jobLocations?.map((location) => location.countryName).filter(Boolean).join(", ") || "",
    employmentType: job.jobType === 2 ? "Full-time" : job.jobType === 1 ? "Part-time" : "",
    experience: job.experience ? String(job.experience) : "",
    salary: formatKekaSalary(job),
    descriptionHtml: job.description || "",
    descriptionText: job.excerpt || "",
    jobUrl: new URL(`${config.portalName === "default" ? "" : `${config.portalName}/`}jobdetails/${job.id}`, domain).toString(),
    publishedAt: job.publishedOn || "",
  }));

  return {
    company,
    provider: "keka",
    canonicalCareersUrl: canonicalUrl,
    jobs,
  };
}
