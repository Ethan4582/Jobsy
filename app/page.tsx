import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { JobList } from "@/components/job-list";
import { PageShell } from "@/components/page-shell";
import { getCompanies, getRecentJobs } from "@/lib/jobs/repository";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [jobs, companies] = await Promise.all([
    getRecentJobs(30),
    getCompanies(),
  ]);
  return (
    <PageShell>
      <main id="main-content" className="page-width home-main">
        <section className="home-hero">
          <div className="hero-copy">
            <h1>Fresh software jobs, gathered at the source.</h1>
            <ul className="hero-points">
              <li>One feed across official company career portals.</li>
              <li>Find openings that may never reach the large job boards.</li>
              <li>Read the essentials here, then continue on the company site.</li>
            </ul>
            <div className="hero-actions">
              <Button size="lg" render={<Link href="/jobs" />}>
                Find a job
              </Button>
              <Button variant="link" render={<Link href="/companies" />}>Browse companies</Button>
            </div>
          </div>
        </section>
        <section aria-labelledby="recent-jobs" className="home-feed">
          <div className="section-heading">
            <div>
              <p className="eyebrow">The latest openings</p>
              <h2 id="recent-jobs">
                Recent roles<Badge variant="secondary">{jobs.length}</Badge>
              </h2>
              <p>Up to 30 newest openings in the current scan.</p>
            </div>
            <Button variant="link" render={<Link href="/jobs" />}>All jobs</Button>
          </div>
          <JobList jobs={jobs} companies={companies} />
          <div className="feed-bottom">
            <Button variant="outline" size="lg" render={<Link href="/jobs" />}>
              Search more jobs
            </Button>
          </div>
        </section>
      </main>
    </PageShell>
  );
}
