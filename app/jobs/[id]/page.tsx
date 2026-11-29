import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Building2Icon, CalendarDaysIcon, ExternalLinkIcon, MapPinIcon, TimerIcon } from "lucide-react";
import { JobList } from "@/components/job-list";
import { PageShell } from "@/components/page-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { displayDate } from "@/lib/jobs/format";
import { getCompanies, getJobById, getRelatedJobs } from "@/lib/jobs/repository";

export const dynamic = "force-dynamic";

interface JobPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: JobPageProps): Promise<Metadata> {
  const job = await getJobById((await params).id);
  return { title: job ? `${job.title} at ${job.companyName}` : "Job" };
}

export default async function JobPage({ params }: JobPageProps) {
  const job = await getJobById((await params).id);
  if (!job) notFound();
  const [{ companyJobs, relatedJobs }, companies] = await Promise.all([getRelatedJobs(job), getCompanies()]);
  const description = job.description ? job.description.split(/\n{2,}/).filter(Boolean) : [];

  return (
    <PageShell>
      <main className="mx-auto w-full max-w-6xl px-4 pt-10 sm:px-6 sm:pt-16">
        <div className="mb-6 text-sm text-muted-foreground">
          <Link href="/jobs" className="whitespace-nowrap hover:text-foreground">Jobs</Link> · <Link href={`/companies/${job.companySlug}`} className="whitespace-nowrap hover:text-foreground">{job.companyName}</Link>
        </div>
        <div className="grid min-w-0 gap-10 lg:grid-cols-[minmax(0,1fr)_18rem] lg:gap-16">
          <article className="min-w-0">
            <Badge variant="secondary">{job.roleCategory}</Badge>
            <h1 className="mt-4 min-w-0 break-words font-display text-3xl font-bold tracking-[-0.03em] sm:text-4xl">{job.title}</h1>
            <p className="mt-3 text-lg text-muted-foreground">{job.companyName} · {job.locationRaw}</p>
            <div className="mt-7 lg:hidden">
              <Button size="lg" render={<a href={job.applyUrl} target="_blank" rel="noreferrer" />}>Apply on company site<ExternalLinkIcon data-icon="inline-end" /></Button>
            </div>
            <Separator className="my-9" />
            <section aria-labelledby="description-heading">
              <h2 id="description-heading" className="font-display text-2xl font-bold tracking-tight">About the role</h2>
              <div className="mt-6 flex max-w-3xl flex-col gap-5 text-foreground/90">
                {description.length > 0 ? description.map((paragraph, index) => <p key={`${index}-${paragraph.slice(0, 24)}`} className="whitespace-pre-line">{paragraph}</p>) : <p>The full description is available on the official job posting.</p>}
              </div>
            </section>
          </article>

          <aside className="h-fit border-t pt-7 lg:sticky lg:top-6 lg:border-t-0 lg:border-l lg:pl-8 lg:pt-0">
            <div className="hidden lg:block">
              <Button size="lg" className="w-full" render={<a href={job.applyUrl} target="_blank" rel="noreferrer" />}>Apply on company site<ExternalLinkIcon data-icon="inline-end" /></Button>
            </div>
            <dl className="mt-7 flex flex-col gap-5 text-sm">
              <div><dt className="flex items-center gap-2 text-muted-foreground"><Building2Icon />Company</dt><dd className="mt-1 font-medium">{job.companyName}</dd></div>
              <div><dt className="flex items-center gap-2 text-muted-foreground"><MapPinIcon />Location</dt><dd className="mt-1 font-medium">{job.locationRaw} · {job.locationType}</dd></div>
              <div><dt className="flex items-center gap-2 text-muted-foreground"><TimerIcon />Employment</dt><dd className="mt-1 font-medium">{job.employmentType}{job.experience ? ` · ${job.experience}` : ""}</dd></div>
              <div><dt className="flex items-center gap-2 text-muted-foreground"><CalendarDaysIcon />Published</dt><dd className="mt-1 font-medium tabular-nums">{displayDate(job.publishedAt || job.firstSeenAt)}</dd></div>
            </dl>
            {job.salary ? <p className="mt-6 rounded-md bg-muted p-3 text-sm font-medium tabular-nums">{job.salary}</p> : null}
          </aside>
        </div>

        {companyJobs.length > 0 ? (
          <section aria-labelledby="more-company" className="mt-20">
            <h2 id="more-company" className="font-display text-xl font-bold">More from {job.companyName}</h2>
            <div className="mt-4"><JobList jobs={companyJobs} companies={companies} /></div>
          </section>
        ) : null}
        {relatedJobs.length > 0 ? (
          <section aria-labelledby="related-roles" className="mt-14">
            <h2 id="related-roles" className="font-display text-xl font-bold">Related roles</h2>
            <div className="mt-4"><JobList jobs={relatedJobs} companies={companies} /></div>
          </section>
        ) : null}
      </main>
    </PageShell>
  );
}
