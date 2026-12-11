import type { Metadata } from "next";
import { PageShell } from "@/components/page-shell";
import { getCompanyBySlug, getJobById } from "@/lib/jobs/repository";
import { officialJobOverview } from "@/lib/jobs/presentation";
import { IssueForm } from "./issue-form";
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Raise an issue", description: "Report an expired job, broken link, or another issue on Jobsy.", robots: { index: false, follow: false } };
export default async function IssuePage({ searchParams }: { searchParams: Promise<{ company?: string; job?: string }> }) {
  const params = await searchParams;
  const job = params.job ? await getJobById(params.job) : null;
  const company = job?.companySlug || params.company ? await getCompanyBySlug(job?.companySlug || params.company || "") : null;
  return <PageShell><main id="main-content" className="page-width page-main issue-page"><h1>Raise an issue</h1><p>Help us keep Jobsy useful and up to date. We’ll review your report.</p><IssueForm companySlug={company?.slug || ""} companyName={company?.name || ""} jobId={job?.id || ""} jobTitle={job?.title || ""} jobUrl={job ? officialJobOverview(job) : ""} /></main></PageShell>;
}
