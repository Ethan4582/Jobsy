import { extractSalary, stripHtml } from "@/lib/jobs/normalize";
import { compactSalary } from "@/lib/jobs/salary";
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
  pay_input_ranges?: Array<{ min_cents?: number; max_cents?: number; currency_type?: string; title?: string }>;
  updated_at?: string;
  first_published?: string;
}

interface GreenhouseResponse {
  jobs: GreenhouseJob[];
}

export function greenhouseSalary(job: Pick<GreenhouseJob, "pay_input_ranges" | "content">): string {
  const ranges = (job.pay_input_ranges || []).flatMap(range => {
    const { min_cents: min, max_cents: max } = range;
    if (typeof min !== "number" || typeof max !== "number" || !Number.isFinite(min) || !Number.isFinite(max) || min < 0 || max <= 0 || min > max) return [];
    const currency = range.currency_type?.trim().toUpperCase() || "";
    const symbol = ({ USD: "$", CAD: "C$", AUD: "A$", SGD: "S$", GBP: "£", EUR: "€", INR: "₹" } as Record<string, string>)[currency] || "";
    const amount = (cents: number) => `${symbol}${compactSalary(String(cents / 100))}`;
    const value = `${amount(min)}${min === max ? "" : `–${amount(max)}`}${currency ? ` ${currency}` : ""}`;
    return [{ title: range.title?.trim(), value }];
  });
  if (ranges.length) return ranges.map(range => `${ranges.length > 1 && range.title ? `${range.title}: ` : ""}${range.value}`).join(" • ");
  return compactSalary(extractSalary(stripHtml(job.content || "")));
}

export function getGreenhouseBoardName(url: string): string {
  const parts = new URL(url).pathname.split("/").filter(Boolean);
  return parts[0] === "boards" ? parts[1] || "" : parts[0] || "";
}

export async function scanGreenhouse(company: CompanySource, canonicalUrl = company.careersUrl): Promise<ScanResult> {
  const board = getGreenhouseBoardName(canonicalUrl);
  if (!board) throw new Error(`Could not determine Greenhouse board from ${canonicalUrl}`);

  const endpoint = `https://boards-api.greenhouse.io/v1/boards/${encodeURIComponent(board)}/jobs?content=true&pay_transparency=true`;
  const payload = await fetchJson<GreenhouseResponse>(endpoint);
  const jobs: ProviderJob[] = payload.jobs.map((job) => ({
    externalId: String(job.id),
    title: job.title,
    department: job.departments?.map((item) => item.name).filter(Boolean).join(", ") || "",
    location: job.location?.name || job.offices?.map((office) => office.location || office.name).filter(Boolean).join(", ") || "",
    salary: greenhouseSalary(job),
    descriptionHtml: job.content || "",
    jobUrl: job.absolute_url,
    applyUrl: job.absolute_url,
    publishedAt: job.first_published || "",
  }));

  return {
    company,
    provider: "greenhouse",
    canonicalCareersUrl: `https://job-boards.greenhouse.io/${board}`,
    jobs,
  };
}
