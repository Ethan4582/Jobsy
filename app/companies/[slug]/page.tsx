import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLinkIcon } from "lucide-react";
import { CompanyMark } from "@/components/company-mark";
import { JobList } from "@/components/job-list";
import { PageShell } from "@/components/page-shell";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { getCompanies, getCompanyBySlug, queryJobs } from "@/lib/jobs/repository";

export const dynamic = "force-dynamic";

interface CompanyPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: CompanyPageProps): Promise<Metadata> {
  const company = await getCompanyBySlug((await params).slug);
  return { title: company?.name || "Company" };
}

export default async function CompanyPage({ params }: CompanyPageProps) {
  const { slug } = await params;
  const company = await getCompanyBySlug(slug);
  if (!company) notFound();
  const [result, companies] = await Promise.all([queryJobs({ company: slug, limit: 50 }), getCompanies()]);

  return (
    <PageShell>
      <main className="mx-auto w-full max-w-5xl px-4 pt-12 sm:px-6 sm:pt-16">
        <header className="flex flex-col items-start gap-5 border-b pb-9 sm:flex-row sm:items-center">
          <CompanyMark name={company.name} websiteUrl={company.websiteUrl} size="lg" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-3xl font-bold tracking-tight">{company.name}</h1>
              <Badge variant="secondary">{company.provider}</Badge>
            </div>
            <p className="mt-2 text-muted-foreground">{result.total} open software {result.total === 1 ? "role" : "roles"}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {company.websiteUrl ? <Button variant="outline" render={<a href={company.websiteUrl} target="_blank" rel="noreferrer" />}>Website<ExternalLinkIcon data-icon="inline-end" /></Button> : null}
            {company.linkedinUrl ? <Button variant="outline" render={<a href={company.linkedinUrl} target="_blank" rel="noreferrer" />}>LinkedIn<ExternalLinkIcon data-icon="inline-end" /></Button> : null}
            <Button variant="outline" render={<a href={company.canonicalCareersUrl} target="_blank" rel="noreferrer" />}>Career page<ExternalLinkIcon data-icon="inline-end" /></Button>
          </div>
        </header>
        <section aria-labelledby="company-roles" className="mt-10">
          <div className="mb-4 flex items-center justify-between gap-4">
            <h2 id="company-roles" className="font-display text-xl font-bold">Open roles</h2>
            <Button variant="ghost" size="sm" render={<Link href={`/jobs?company=${company.slug}`} />}>View in job feed</Button>
          </div>
          <JobList jobs={result.jobs} companies={companies} />
        </section>
      </main>
    </PageShell>
  );
}
