import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { CompanyProfile, companyJobsPath } from "@/components/company-profile";
import { getCompanyBySlug, getJobById } from "@/lib/jobs/repository";
import { jobPath } from "@/lib/jobs/presentation";
export const dynamic = "force-dynamic";
interface Props { params: Promise<{ id: string }>; searchParams: Promise<{ tab?: string | string[] }> }
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const company = await getCompanyBySlug((await params).id);
  return { title: company?.name || "Job", description: company?.profile?.tagline, alternates: company ? { canonical: `/jobs/${encodeURIComponent(company.slug)}` } : undefined };
}
export default async function CompanyOrLegacyJobPage({ params, searchParams }: Props) {
  const { id } = await params;
  const company = await getCompanyBySlug(id);
  if (company) {
    const requestedTab = (await searchParams).tab;
    const tab = (Array.isArray(requestedTab) ? requestedTab[0] : requestedTab) === "jobs" ? "jobs" : "company";
    if (tab === "jobs") permanentRedirect(companyJobsPath(company.slug));
    return <CompanyProfile company={company} />;
  }
  const job = await getJobById(id);
  if (job) permanentRedirect(jobPath(job));
  notFound();
}
