import type { Metadata } from "next";
import Link from "next/link";
import { SearchIcon, ChevronDownIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { JobList } from "@/components/job-list";
import { PageShell } from "@/components/page-shell";
import { getPublicCompanies, getRecentJobs, getSnapshotGeneratedAt } from "@/lib/jobs/repository";

export const metadata: Metadata = { alternates: { canonical: "/" } };
export const dynamic = "force-dynamic";

const QUICK_TAGS = [
  { label: "Backend", href: "/jobs?category=Backend" },
  { label: "Frontend", href: "/jobs?category=Frontend" },
  { label: "Full stack", href: "/jobs?category=Full+stack" },
  { label: "AI / ML", href: "/jobs?category=AI+%2F+ML" },
  { label: "Data", href: "/jobs?category=Data" },
  { label: "Remote", href: "/jobs?locationType=Remote" },
  { label: "India", href: "/jobs?country=India" },
];

export default async function HomePage() {
  const [jobs, companies, generatedAt] = await Promise.all([
    getRecentJobs(30),
    getPublicCompanies(),
    getSnapshotGeneratedAt(),
  ]);
  const openRoles = companies.reduce((sum, company) => sum + company.openRoleCount, 0);
  const updated = generatedAt ? new Intl.DateTimeFormat("en", { month: "short", day: "numeric" }).format(
    new Date(generatedAt),
  ) : "Not scanned yet";
  return (
    <PageShell>
      <main id="main-content" className="page-width home-main">
        <section className="home-hero">
          <span className="hero-pill">
            {openRoles.toLocaleString()} open roles · Updated {updated}
          </span>
          <h1>Fresh jobs, straight from the source.</h1>
          <p className="hero-sub">
            Find your next role on official company career pages. Free to browse, no account needed.
          </p>
          <form className="hero-search" action="/jobs" method="get" role="search">
            <SearchIcon aria-hidden="true" />
            <input
              type="search"
              name="q"
              aria-label="Search jobs"
              placeholder="Job title, skill, or company…"
            />
            <span className="hero-location"><select name="country" aria-label="Location" defaultValue="">
              <option value="">Anywhere</option>
              <option value="India">India</option>
              <option value="United States">United States</option>
              <option value="United Kingdom">United Kingdom</option>
              <option value="Canada">Canada</option>
            </select><ChevronDownIcon aria-hidden="true" /></span>
            <Button type="submit" size="lg">
              Search
            </Button>
          </form>
          <nav className="hero-tags" aria-label="Browse by category">
            {QUICK_TAGS.map((tag) => (
              <Link key={tag.label} href={tag.href}>
                {tag.label}
              </Link>
            ))}
          </nav>
        </section>
        <section aria-labelledby="recent-jobs" className="home-feed">
          <div className="section-heading compact">
            <div>
              <p className="eyebrow">The latest openings</p>
              <h2 id="recent-jobs">Recently added</h2>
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
