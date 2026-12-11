import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { CompanyProfile, companyJobsPath } from "@/components/company-profile";
import { getCompanyBySlug, getJobById } from "@/lib/jobs/repository";
import { jobPath } from "@/lib/jobs/presentation";
export const dynamic = "force-dynamic";
interface Props { params: Promise<{ id: string }>; searchParams: Promise<{ tab?: string | string[] }> }
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const company = await getCompanyBySlug((await params).id);
  if (!company) return { title: "Job" };
  const url = `/jobs/${encodeURIComponent(company.slug)}`;
  const title = `${company.name} jobs`;
  const description = company.profile?.tagline || `${company.openRoleCount} open roles at ${company.name}, straight from their career page.`;
  const image = { url: `${url}/social-image`, width: 1200, height: 630, alt: `${company.name} on Jobsy` };
  return { title, description, alternates: { canonical: url }, openGraph: { type: "website", title, description, url, images: [image] }, twitter: { card: "summary_large_image", title, description, images: [image] } };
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
