import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLinkIcon } from "lucide-react";
import { JobList } from "@/components/job-list";
import { JobDescription } from "@/components/job-description";
import { PageShell } from "@/components/page-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { displayDate } from "@/lib/jobs/format";
import { companyPath, locationLabel } from "@/lib/jobs/presentation";
import { getCompanies, getJobByCompanyAndExternalId, getRelatedJobs } from "@/lib/jobs/repository";

export const dynamic = "force-dynamic";
interface Props { params: Promise<{ id: string; jobId: string }> }
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id, jobId } = await params;
  const job = await getJobByCompanyAndExternalId(id, jobId);
  return { title: job ? `${job.title} at ${job.companyName}` : "Job" };
}
export default async function JobPage({ params }: Props) {
  const { id, jobId } = await params;
  const job = await getJobByCompanyAndExternalId(id, jobId);
  if (!job) notFound();
  const [{ companyJobs, relatedJobs }, companies] = await Promise.all([getRelatedJobs(job), getCompanies()]);
  const company = companies.find((item) => item.slug === job.companySlug);
  const originalLink = <Button size="lg" render={<a href={job.jobUrl} target="_blank" rel="noreferrer" />}>Read original job<ExternalLinkIcon data-icon="inline-end" /></Button>;
  return <PageShell><main className="mx-auto w-full max-w-6xl px-4 pt-10 sm:px-6 sm:pt-14">
    <nav aria-label="Breadcrumb" className="mb-8 flex flex-wrap gap-2 text-sm text-muted-foreground"><Link href="/jobs" className="hover:text-primary">Jobs</Link><span>/</span><Link href={companyPath(job.companySlug)} className="hover:text-primary">{job.companyName}</Link></nav>
    <div className="grid min-w-0 gap-10 lg:grid-cols-[minmax(0,1fr)_17rem] lg:gap-14">
      <article className="min-w-0">
        <Badge variant="secondary">{job.roleCategory}</Badge>
        <h1 className="mt-4 break-words font-display text-3xl font-bold leading-tight tracking-tight sm:text-4xl">{job.title}</h1>
        <p className="mt-4 text-muted-foreground"><Link href={companyPath(job.companySlug)} className="text-foreground hover:underline">{job.companyName}</Link> · {locationLabel(job.locationRaw, job.locationType)}</p>
        {job.status === "closed" ? <p role="status" className="mt-5 text-sm text-muted-foreground">This role is no longer listed. Explore the openings below.</p> : <div className="mt-6 lg:hidden">{originalLink}</div>}
        <Separator className="my-8" />
        <section aria-labelledby="role-heading"><h2 id="role-heading" className="font-display text-xl font-bold">Role at a glance</h2><p className="mt-2 text-xs text-muted-foreground">Selected excerpts from the employer. Read the original for all requirements and details.</p><JobDescription text={job.description} /></section>
        <a href={job.jobUrl} target="_blank" rel="noreferrer" className="mt-8 inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline">Full description on the company site<ExternalLinkIcon className="size-4" /></a>
      </article>
      <aside className="h-fit rounded-xl border bg-card p-5 lg:sticky lg:top-6">
        {job.status === "open" ? <div className="hidden lg:block">{originalLink}<Separator className="my-6" /></div> : null}
        <h2 className="text-sm font-semibold">Job details</h2>
        <dl className="mt-5 flex flex-col gap-5 text-sm [&_dt]:text-xs [&_dt]:text-muted-foreground [&_dd]:mt-1.5 [&_dd]:leading-relaxed">
          <div><dt>Company</dt><dd><Link href={companyPath(job.companySlug)} className="font-medium text-primary hover:underline">{job.companyName}</Link></dd>{company?.linkedinUrl ? <dd><a href={company.linkedinUrl} target="_blank" rel="noreferrer" className="text-primary hover:underline">LinkedIn ↗</a></dd> : null}</div>
          <div><dt>Location</dt><dd>{locationLabel(job.locationRaw, job.locationType)}</dd></div>
          {job.employmentType !== "Unknown" ? <div><dt>Employment</dt><dd>{job.employmentType}</dd></div> : null}
          {job.salary ? <div><dt>Compensation</dt><dd>{job.salary}</dd></div> : null}
          <div><dt>First found on Jobsy</dt><dd><time dateTime={job.firstSeenAt}>{displayDate(job.firstSeenAt)}</time></dd></div>
          <div><dt>Last checked</dt><dd><time dateTime={job.lastSeenAt}>{displayDate(job.lastSeenAt)}</time></dd></div>
          {job.publishedAt ? <div><dt>Published · reported by {job.provider}</dt><dd><time dateTime={job.publishedAt}>{displayDate(job.publishedAt)}</time></dd></div> : null}
        </dl>
      </aside>
    </div>
    <section aria-label="Explore more roles" className="mt-14 border-t pt-6">
      <Tabs defaultValue="company"><TabsList variant="line"><TabsTrigger value="company">More from company</TabsTrigger><TabsTrigger value="related">Related roles</TabsTrigger></TabsList>
        <TabsContent value="company" className="mt-5"><JobList jobs={companyJobs} companies={companies} /></TabsContent>
        <TabsContent value="related" className="mt-5"><JobList jobs={relatedJobs} companies={companies} /></TabsContent>
      </Tabs>
    </section>
  </main></PageShell>;
}
