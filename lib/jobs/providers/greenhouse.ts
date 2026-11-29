import { fetchJson } from "@/lib/jobs/http";
import type { CompanySource, ProviderJob, ScanResult } from "@/lib/jobs/types";

interface GreenhouseJob {
  id: number;
  title: string;
  absolute_url: string;
  location?: { name?: string };
  departments?: Array<{ name?: string }>;
  offices?: Array<{ name?: string; location?: string }>;
  content?: string;
  updated_at?: string;
  first_published?: string;
}

interface GreenhouseResponse {
  jobs: GreenhouseJob[];
}

export function getGreenhouseBoardName(url: string): string {
  const parts = new URL(url).pathname.split("/").filter(Boolean);
  return parts[0] === "boards" ? parts[1] || "" : parts[0] || "";
}

export async function scanGreenhouse(company: CompanySource, canonicalUrl = company.careersUrl): Promise<ScanResult> {
  const board = getGreenhouseBoardName(canonicalUrl);
  if (!board) throw new Error(`Could not determine Greenhouse board from ${canonicalUrl}`);

  const endpoint = `https://boards-api.greenhouse.io/v1/boards/${encodeURIComponent(board)}/jobs?content=true`;
  const payload = await fetchJson<GreenhouseResponse>(endpoint);
  const jobs: ProviderJob[] = payload.jobs.map((job) => ({
    externalId: String(job.id),
    title: job.title,
    department: job.departments?.map((item) => item.name).filter(Boolean).join(", ") || "",
    location: job.location?.name || job.offices?.map((office) => office.location || office.name).filter(Boolean).join(", ") || "",
    descriptionHtml: job.content || "",
    jobUrl: job.absolute_url,
    applyUrl: job.absolute_url,
    publishedAt: job.first_published || job.updated_at || "",
  }));

  return {
    company,
    provider: "greenhouse",
    canonicalCareersUrl: `https://job-boards.greenhouse.io/${board}`,
    jobs,
  };
}
