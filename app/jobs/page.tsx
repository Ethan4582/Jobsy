import type { Metadata } from "next";
import { JobList } from "@/components/job-list";
import { JobsFilter } from "@/components/jobs-filter";
import { PageShell } from "@/components/page-shell";
import { PaginationNav } from "@/components/pagination-nav";
import { getCompanies, queryJobs } from "@/lib/jobs/repository";

export const metadata: Metadata = { title: "Jobs" };
export const dynamic = "force-dynamic";

interface JobsPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function single(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function JobsPage({ searchParams }: JobsPageProps) {
  const raw = await searchParams;
  const values = {
    q: single(raw.q),
    category: single(raw.category),
    locationType: single(raw.locationType),
    country: single(raw.country),
    employmentType: single(raw.employmentType),
    date: single(raw.date),
    company: single(raw.company),
  };
  const page = Number(single(raw.page) || 1);
  const [result, companies] = await Promise.all([
    queryJobs({ ...values, page, limit: 30 }),
    getCompanies(),
  ]);

  return (
    <PageShell>
      <main id="main-content" className="page-width page-main">
        <header className="page-heading">
          <p className="eyebrow">Find your next role</p>
          <h1>
            Software roles<span className="brand-dot">.</span>
          </h1>
          <p className="mt-2 text-muted-foreground">
            Search normalized titles, companies, role families, and job
            summaries.
          </p>
        </header>
        <section aria-label="Job filters" className="filter-panel">
          <JobsFilter
            values={values}
            companyName={
              companies.find((company) => company.slug === values.company)?.name
            }
          />
        </section>
        <section aria-labelledby="job-results" className="mt-10">
          <div className="results-bar">
            <h2 id="job-results">
              {result.total.toLocaleString()}{" "}
              {result.total === 1 ? "role" : "roles"}
            </h2>
            <p className="text-sm text-muted-foreground">Newest first</p>
          </div>
          <JobList jobs={result.jobs} companies={companies} />
          <PaginationNav
            page={result.page}
            pageCount={result.pageCount}
            searchParams={values}
          />
        </section>
      </main>
    </PageShell>
  );
}
