import { FlagIcon } from "lucide-react";
import { getSiteOrigin } from "@/lib/site-origin";
import { compactSalary } from "@/lib/jobs/salary";
import { formatRelativeDate } from "@/lib/jobs/format";
import { BookmarkButton } from "@/components/bookmark-button";
import { bookmarkData } from "@/lib/bookmarks";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CompanyHeading, CompanyInfo } from "@/components/company-info";
import { CompanyMark } from "@/components/company-mark";
import { companyJobsPath } from "@/components/company-profile";
import { JobList } from "@/components/job-list";
import { JobDescription } from "@/components/job-description";
import { PageShell } from "@/components/page-shell";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { companyPath, jobPath, locationLabel, officialJobOverview } from "@/lib/jobs/presentation";
import { getCompaniesBySlugs, getJobByCompanyAndExternalId, getRelatedJobs } from "@/lib/jobs/repository";

export const dynamic = "force-dynamic";
interface Props { params: Promise<{ id: string; jobId: string }> }
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id, jobId } = await params;
  const job = await getJobByCompanyAndExternalId(id, jobId);
  if (!job) return { title: "Job" };
  const title = `${job.title} at ${job.companyName}`;
  const origin = await getSiteOrigin();
  const url = origin + jobPath(job);
  const image = { url: `${url}/social-image`, width: 1200, height: 630, alt: `${job.title} at ${job.companyName}` };
  const description = [compactSalary(job.salary || ""), locationLabel(job.locationRaw, job.locationType), job.descriptionSnippet].filter(Boolean).join(" · ");
  return { title, description, alternates: { canonical: url }, openGraph: { type: "article", siteName: "Jobsy", title, description, url, images: [image] }, twitter: { card: "summary_large_image", title, description, images: [image] } };
}
export default async function JobPage({ params }: Props) {
  const { id, jobId } = await params;
  const job = await getJobByCompanyAndExternalId(id, jobId);
  if (!job) notFound();
  const origin = await getSiteOrigin();
  const { companyJobs, relatedJobs } = await getRelatedJobs(job);
  // Only the companies this page shows: the job's own and those in "Similar jobs".
  const companies = await getCompaniesBySlugs([job.companySlug, ...relatedJobs.map((related) => related.companySlug)]);
  const company = companies.find(item => item.slug === job.companySlug);
  const visa = job.description.match(/(?:will (?:provide |offer )?(?:visa )?sponsor(?:ship)?|visa sponsorship (?:is )?(?:available|provided|not available)|(?:cannot|do not|does not|will not) (?:provide |offer )?(?:visa )?sponsor(?:ship)?)/i)?.[0];
  const sourceDate = job.publishedAt || job.firstSeenAt;
  const details = [
    { label: "Job type", value: job.employmentType !== "Unknown" ? job.employmentType : "" },
    { label: "Role", value: [job.family, job.specialization || job.roleCategory].filter(Boolean).join(" / ") },
    { label: "Experience", value: job.experience },
    { label: "Workplace", value: job.locationType !== "Unknown" ? job.locationType : "" },
    { label: "Country", value: job.country && job.country !== "Unspecified" ? job.country : "" },
    { label: "Department", value: job.department },
    { label: "Visa", value: visa },
  ].filter(item => item.value);
  return <PageShell><main id="main-content" className="page-width page-main job-detail">
    <Breadcrumb className="breadcrumbs profile-breadcrumbs"><BreadcrumbList>
      <BreadcrumbItem><BreadcrumbLink render={<Link href="/" />}>Home</BreadcrumbLink></BreadcrumbItem><BreadcrumbSeparator />
      <BreadcrumbItem><BreadcrumbLink render={<Link href={companyPath(job.companySlug)} />}>{job.companyName}</BreadcrumbLink></BreadcrumbItem><BreadcrumbSeparator />
      <BreadcrumbItem><BreadcrumbPage>{job.title}</BreadcrumbPage></BreadcrumbItem>
    </BreadcrumbList></Breadcrumb>
    <div className="company-detail-layout">
      <article className="company-detail-main">
        {company ? <CompanyHeading company={company} headingLevel="h2" share={{ url: `${origin}${jobPath(job)}`, text: `${job.title} at ${job.companyName}` }} /> : <p>{job.companyName}</p>}
        <Card className="job-apply-card">
          <CardHeader><div className="job-title-apply"><CardTitle><h1>{job.title}</h1></CardTitle><div className="job-action-controls"><BookmarkButton entry={bookmarkData(job, company)} />{job.status === "open" ? <div className="job-apply-date"><Button className="apply-button" size="lg" render={<a href={officialJobOverview(job)} target="_blank" rel="noreferrer" />}>Apply</Button><time dateTime={sourceDate}>{job.publishedAt ? "Posted" : "Added"} {formatRelativeDate(sourceDate)}</time></div> : null}</div></div><p className="job-summary-location">{[compactSalary(job.salary || ""), locationLabel(job.locationRaw, job.locationType)].filter(Boolean).join(" • ")}</p></CardHeader>
          <CardContent>
            <dl className="job-summary-grid">{details.map(item => <div key={item.label}><dt>{item.label}</dt><dd>{item.value}</dd></div>)}</dl>
            {job.status === "closed" ? <Alert><AlertTitle>Role closed</AlertTitle><AlertDescription>This role is no longer listed. Explore the openings below.</AlertDescription></Alert> : null}
          </CardContent>
        </Card>
        <section aria-labelledby="role-heading" className="role-description-section"><h2 id="role-heading">About the role</h2><JobDescription text={job.description} /></section>
        <p className="job-independence-notice">Jobsy is an independent platform providing information about job openings. We are not affiliated with {job.companyName} and do not process applications. <Link href="/terms-of-service">Terms of Service</Link>.</p>
        <Button className="apply-button report-issue-button" size="sm" render={<Link href={`/issue?${new URLSearchParams({ job: job.id, company: job.companySlug })}`} />}><FlagIcon aria-hidden="true" />Report an issue</Button>
      </article>
      <aside className="company-detail-aside" aria-label="Company information and similar jobs">
        {company ? <CompanyInfo company={company} jobId={job.id} /> : null}
        {relatedJobs.length ? <Card className="similar-jobs-card"><CardHeader><CardTitle>Similar jobs</CardTitle></CardHeader><CardContent><ul>{relatedJobs.map(related => <li key={related.id}><Link href={jobPath(related)}><CompanyMark name={related.companyName} logoUrl={companies.find(item => item.slug === related.companySlug)?.profile?.logoUrl} /><div><span>{related.companyName}</span><strong>{related.title}</strong></div></Link></li>)}</ul></CardContent></Card> : null}
      </aside>
    </div>
    {companyJobs.length ? <section className="more-company-jobs" aria-labelledby="more-company-heading"><div className="company-section-heading"><h2 id="more-company-heading">More from {job.companyName}</h2><Link href={companyJobsPath(job.companySlug)}>Browse all</Link></div><JobList showBookmark={false} compactCompany jobs={companyJobs} companies={companies} /></section> : null}
  </main></PageShell>;
}
