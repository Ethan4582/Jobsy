import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { JobList } from "@/components/job-list";
import { JobDescription } from "@/components/job-description";
import { PageShell } from "@/components/page-shell";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { displayDate } from "@/lib/jobs/format";
import { companyPath, locationLabel } from "@/lib/jobs/presentation";
import {
  getCompanies,
  getJobByCompanyAndExternalId,
  getRelatedJobs,
} from "@/lib/jobs/repository";

export const dynamic = "force-dynamic";
interface Props {
  params: Promise<{ id: string; jobId: string }>;
}
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id, jobId } = await params;
  const job = await getJobByCompanyAndExternalId(id, jobId);
  return { title: job ? `${job.title} at ${job.companyName}` : "Job" };
}
export default async function JobPage({ params }: Props) {
  const { id, jobId } = await params;
  const job = await getJobByCompanyAndExternalId(id, jobId);
  if (!job) notFound();
  const [{ companyJobs, relatedJobs }, companies] = await Promise.all([
    getRelatedJobs(job),
    getCompanies(),
  ]);
  const company = companies.find((item) => item.slug === job.companySlug);
  const originalLink = (
    <Button
      size="lg"
      render={<a href={job.jobUrl} target="_blank" rel="noreferrer" />}
    >
      Read original job
    </Button>
  );
  return (
    <PageShell>
      <main id="main-content" className="page-width page-main job-detail">
        <Breadcrumb className="mb-8"><BreadcrumbList><BreadcrumbItem><BreadcrumbLink render={<Link href="/jobs" />}>Jobs</BreadcrumbLink></BreadcrumbItem><BreadcrumbSeparator /><BreadcrumbItem><BreadcrumbLink render={<Link href={companyPath(job.companySlug)} />}>{job.companyName}</BreadcrumbLink></BreadcrumbItem><BreadcrumbSeparator /><BreadcrumbItem><BreadcrumbPage>{job.title}</BreadcrumbPage></BreadcrumbItem></BreadcrumbList></Breadcrumb>
        <div className="profile-layout">
          <article className="min-w-0 role-article">
            <Badge variant="secondary">{job.roleCategory}</Badge>
            <h1 className="role-title">{job.title}</h1>
            <p className="mt-4 text-muted-foreground">
              <Link
                href={companyPath(job.companySlug)}
                className="text-foreground hover:underline"
              >
                {job.companyName}
              </Link>{" "}
              · {locationLabel(job.locationRaw, job.locationType)}
            </p>
            {job.status === "closed" ? (
              <Alert className="mt-5"><AlertTitle>Role closed</AlertTitle><AlertDescription>This role is no longer listed. Explore the openings below.</AlertDescription></Alert>
            ) : (
              <div className="mt-6 lg:hidden">{originalLink}</div>
            )}
            <Separator className="my-8" />
            <section aria-labelledby="role-heading">
              <h2 id="role-heading" className="font-display text-xl font-bold">
                Role at a glance
              </h2>
              <p className="mt-2 text-xs text-muted-foreground">
                Selected excerpts from the employer. Read the original for all
                requirements and details.
              </p>
              <JobDescription text={job.description} />
            </section>
            <Button className="mt-8" variant="link" render={<a href={job.jobUrl} target="_blank" rel="noreferrer" />}>Full description on the company site</Button>
          </article>
          <Card className="metadata-card role-metadata">
            <CardHeader><CardTitle>Job details</CardTitle></CardHeader>
            <CardContent>
            {job.status === "open" ? (
              <div className="hidden lg:block">
                {originalLink}
                <Separator className="my-6" />
              </div>
            ) : null}
            <dl className="mt-5 flex flex-col gap-5 text-sm [&_dt]:text-xs [&_dt]:text-muted-foreground [&_dd]:mt-1.5 [&_dd]:leading-relaxed">
              <div>
                <dt>Company</dt>
                <dd>
                  <Link
                    href={companyPath(job.companySlug)}
                    className="font-medium text-primary hover:underline"
                  >
                    {job.companyName}
                  </Link>
                </dd>
                {company?.linkedinUrl ? (
                  <dd>
                    <a
                      href={company.linkedinUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-primary hover:underline"
                    >
                      LinkedIn
                    </a>
                  </dd>
                ) : null}
              </div>
              <div>
                <dt>Location</dt>
                <dd>{locationLabel(job.locationRaw, job.locationType)}</dd>
              </div>
              {job.employmentType !== "Unknown" ? (
                <div>
                  <dt>Employment</dt>
                  <dd>{job.employmentType}</dd>
                </div>
              ) : null}
              {job.salary ? (
                <div>
                  <dt>Compensation</dt>
                  <dd>{job.salary}</dd>
                </div>
              ) : null}
              <div>
                <dt>First found on Jobsy</dt>
                <dd>
                  <time dateTime={job.firstSeenAt}>
                    {displayDate(job.firstSeenAt)}
                  </time>
                </dd>
              </div>
              <div>
                <dt>Last checked</dt>
                <dd>
                  <time dateTime={job.lastSeenAt}>
                    {displayDate(job.lastSeenAt)}
                  </time>
                </dd>
              </div>
              {job.publishedAt ? (
                <div>
                  <dt>Published · reported by {job.provider}</dt>
                  <dd>
                    <time dateTime={job.publishedAt}>
                      {displayDate(job.publishedAt)}
                    </time>
                  </dd>
                </div>
              ) : null}
            </dl>
            </CardContent>
          </Card>
        </div>
        <section
          aria-label="Explore more roles"
          className="mt-14"
        >
          <Separator className="mb-6" />
          <Tabs defaultValue="company">
            <TabsList variant="line">
              <TabsTrigger value="company">More from company</TabsTrigger>
              <TabsTrigger value="related">Related roles</TabsTrigger>
            </TabsList>
            <TabsContent value="company" className="mt-5">
              <JobList jobs={companyJobs} companies={companies} />
            </TabsContent>
            <TabsContent value="related" className="mt-5">
              <JobList jobs={relatedJobs} companies={companies} />
            </TabsContent>
          </Tabs>
        </section>
      </main>
    </PageShell>
  );
}
