import Link from "next/link";
import { CompanyHeading, CompanyInfo } from "@/components/company-info";
import { PageShell } from "@/components/page-shell";
import { JobList } from "@/components/job-list";
import { PaginationNav } from "@/components/pagination-nav";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import { queryJobs } from "@/lib/jobs/repository";
import type { CompanyRecord } from "@/lib/jobs/types";

export function companyJobsPath(slug: string): string { return `/companies/${encodeURIComponent(slug)}/jobs`; }

export async function CompanyProfile({ company, allJobs = false, page = 1 }: { company: CompanyRecord; allJobs?: boolean; page?: number }) {
  const result = await queryJobs({ company: company.slug, limit: allJobs ? 50 : 10, page: allJobs ? page : 1 });
  return <PageShell><main id="main-content" className="page-width page-main company-page">
    <Breadcrumb className="breadcrumbs profile-breadcrumbs"><BreadcrumbList>
      <BreadcrumbItem><BreadcrumbLink render={<Link href="/" />}>Home</BreadcrumbLink></BreadcrumbItem><BreadcrumbSeparator />
      <BreadcrumbItem><BreadcrumbLink render={<Link href="/companies" />}>Companies</BreadcrumbLink></BreadcrumbItem><BreadcrumbSeparator />
      <BreadcrumbItem><BreadcrumbPage>{company.name}</BreadcrumbPage></BreadcrumbItem>
    </BreadcrumbList></Breadcrumb>
    <div className="company-detail-layout">
      <div className="company-detail-main">
        <CompanyHeading company={company} />
        <section className="profile-jobs" aria-labelledby="company-jobs-heading">
          <div className="company-section-heading"><h2 id="company-jobs-heading">Jobs at {company.name} <span>({result.total})</span></h2></div>
          <JobList showBookmark={false} compactCompany jobs={result.jobs} companies={[company]} />
          {allJobs ? <PaginationNav page={result.page} pageCount={result.pageCount} searchParams={{}} basePath={companyJobsPath(company.slug)} /> : result.total > 10 ? <Button className="company-view-all" variant="outline" render={<Link href={companyJobsPath(company.slug)} />}>View all {result.total} jobs</Button> : null}
        </section>
      </div>
      <aside className="company-detail-aside" aria-label="Company information"><CompanyInfo company={company} /></aside>
    </div>
  </main></PageShell>;
}
