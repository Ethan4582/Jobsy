import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CompanyProfile } from "@/components/company-profile";
import { getCompanyBySlug } from "@/lib/jobs/repository";
export const dynamic = "force-dynamic";
interface Props { params: Promise<{ slug: string }>; searchParams: Promise<{ page?: string }> }
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const company = await getCompanyBySlug((await params).slug);
  return { title: company ? `Jobs at ${company.name}` : "Company jobs", alternates: { canonical: `/companies/${encodeURIComponent((await params).slug)}/jobs` } };
}
export default async function CompanyJobsPage({ params, searchParams }: Props) {
  const company = await getCompanyBySlug((await params).slug);
  if (!company) notFound();
  return <CompanyProfile company={company} allJobs page={Number((await searchParams).page) || 1} />;
}
