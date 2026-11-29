import { fetchJson } from "@/lib/jobs/http";
import type { CompanySource, ProviderJob, ScanResult } from "@/lib/jobs/types";

interface AshbyJob {
  id: string;
  title: string;
  department?: string;
  team?: string;
  employmentType?: string;
  location?: string;
  publishedAt?: string;
  isListed?: boolean;
  isRemote?: boolean;
  workplaceType?: string;
  address?: { postalAddress?: { addressCountry?: string } };
  jobUrl: string;
  applyUrl?: string;
  descriptionHtml?: string;
}

interface AshbyResponse {
  jobs: AshbyJob[];
}

export function getAshbyBoardName(url: string): string {
  const pathname = new URL(url).pathname.replace(/^\/+|\/+$/g, "");
  return pathname.split("/")[0] || "";
}

export async function scanAshby(company: CompanySource, canonicalUrl = company.careersUrl): Promise<ScanResult> {
  const board = getAshbyBoardName(canonicalUrl);
  if (!board) throw new Error(`Could not determine Ashby board from ${canonicalUrl}`);

  const endpoint = `https://api.ashbyhq.com/posting-api/job-board/${encodeURIComponent(board)}`;
  const payload = await fetchJson<AshbyResponse>(endpoint);
  const jobs: ProviderJob[] = payload.jobs
    .filter((job) => job.isListed !== false)
    .map((job) => ({
      externalId: job.id,
      title: job.title,
      department: job.department || job.team || "",
      location: job.location || "",
      country: job.address?.postalAddress?.addressCountry || "",
      employmentType: job.employmentType || "",
      workplaceType: job.workplaceType || (job.isRemote ? "Remote" : ""),
      descriptionHtml: job.descriptionHtml || "",
      jobUrl: job.jobUrl,
      applyUrl: job.applyUrl || job.jobUrl,
      publishedAt: job.publishedAt || "",
    }));

  return {
    company,
    provider: "ashby",
    canonicalCareersUrl: `https://jobs.ashbyhq.com/${board}`,
    jobs,
  };
}
