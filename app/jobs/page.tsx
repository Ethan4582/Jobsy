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
  const [result, companies] = await Promise.all([queryJobs({ ...values, page, limit: 30 }), getCompanies()]);

  return (
    <PageShell>
      <main className="mx-auto w-full max-w-5xl px-4 pt-12 sm:px-6 sm:pt-16">
        <header className="max-w-2xl">
          <h1 className="font-display text-3xl font-bold tracking-tight">Software roles</h1>
          <p className="mt-2 text-muted-foreground">Search normalized titles, companies, role families, and job summaries.</p>
        </header>
        <section aria-label="Job filters" className="mt-8">
          <JobsFilter values={values} companyName={companies.find((company) => company.slug === values.company)?.name} />
        </section>
        <section aria-labelledby="job-results" className="mt-10">
          <div className="mb-4 flex items-center justify-between gap-4">
            <h2 id="job-results" className="font-display text-xl font-bold">{result.total.toLocaleString()} {result.total === 1 ? "role" : "roles"}</h2>
            <p className="text-sm text-muted-foreground">Newest first</p>
          </div>
          <JobList jobs={result.jobs} companies={companies} />
          <PaginationNav page={result.page} pageCount={result.pageCount} searchParams={values} />
        </section>
      </main>
    </PageShell>
  );
}
