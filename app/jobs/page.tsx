import type { Metadata } from "next";
import { FilterDisclosure } from "@/components/filter-disclosure";
import { JobList } from "@/components/job-list";
import { JobsFilter } from "@/components/jobs-filter";
import { PageShell } from "@/components/page-shell";
import { PaginationNav } from "@/components/pagination-nav";
import { getPublicCompanies, getJobFacets, queryJobs } from "@/lib/jobs/repository";

export const metadata: Metadata = { title: "Jobs", alternates: { canonical: "/jobs" } };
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
    category: raw.category,
    locationType: raw.locationType,
    country: raw.country,
    employmentType: raw.employmentType,
    date: single(raw.date),
    company: single(raw.company),
  };
  const page = Number(single(raw.page) || 1);
  const [result, companies, facets] = await Promise.all([
    queryJobs({ ...values, page, limit: 30 }),
    getPublicCompanies(),
    getJobFacets(values),
  ]);

  return (
    <PageShell>
      <main id="main-content" className="page-width page-main">
        <header className="page-heading">
          <p className="eyebrow">The job board</p>
          <h1>
            Find your next role<span className="brand-dot">.</span>
          </h1>
          <p className="mt-2 text-muted-foreground">
            Explore open roles from company career pages.
          </p>
        </header>
        <div className="directory-layout jobs-layout split-directory">
          <FilterDisclosure>
          <JobsFilter
            values={values}
            facets={facets}
            companyName={
              companies.find((company) => company.slug === values.company)?.name
            }
          />
          </FilterDisclosure>
        <section aria-labelledby="job-results" className="jobs-results directory-results">
          <div className="results-bar">
            <h2 id="job-results">
              {result.total.toLocaleString()}{" "}
              {result.total === 1 ? "role" : "roles"}
            </h2>
          </div>
          <div className="directory-rows" tabIndex={0} role="region" aria-label="Job results">
          <JobList jobs={result.jobs} companies={companies} />
          <PaginationNav
            page={result.page}
            pageCount={result.pageCount}
            searchParams={values}
          />
          </div>
        </section>
        </div>
      </main>
    </PageShell>
  );
}
