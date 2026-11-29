import Link from "next/link";
import { ArrowRightIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { JobList } from "@/components/job-list";
import { PageShell } from "@/components/page-shell";
import { getCompanies, getRecentJobs } from "@/lib/jobs/repository";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [jobs, companies] = await Promise.all([getRecentJobs(30), getCompanies()]);

  return (
    <PageShell>
      <main className="mx-auto w-full max-w-5xl px-4 pt-14 sm:px-6 sm:pt-20">
        <section className="max-w-2xl">
          <h1 className="font-display text-4xl font-bold tracking-[-0.035em] sm:text-5xl">Fresh software roles, without the noise.</h1>
          <p className="mt-4 max-w-xl text-muted-foreground">
            Recent openings collected from official company career pages. Every application link returns you to the source.
          </p>
        </section>

        <section aria-labelledby="recent-jobs" className="mt-14">
          <div className="mb-5 flex items-end justify-between gap-4">
            <div>
              <h2 id="recent-jobs" className="font-display text-2xl font-bold tracking-tight">Recent roles</h2>
              <p className="mt-1 text-sm text-muted-foreground">Up to 30 newest openings in the current scan.</p>
            </div>
          </div>
          <JobList jobs={jobs} companies={companies} />
          <div className="mt-8">
            <Button variant="outline" size="lg" render={<Link href="/jobs" />}>
              Search more jobs <ArrowRightIcon data-icon="inline-end" />
            </Button>
          </div>
        </section>
      </main>
    </PageShell>
  );
}
