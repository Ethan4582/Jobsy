import Link from "next/link";
import { BriefcaseBusinessIcon, GlobeIcon, NetworkIcon, UsersIcon } from "lucide-react";
import { CompanyMark } from "./company-mark";
import { PageShell } from "./page-shell";
import { Badge } from "./ui/badge";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "./ui/breadcrumb";
import { Button } from "./ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "./ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "./ui/empty";
import { Separator } from "./ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";
import { formatRelativeDate } from "@/lib/jobs/format";
import { jobPath, locationLabel } from "@/lib/jobs/presentation";
import { queryJobs } from "@/lib/jobs/repository";
import type { CompanyRecord, NormalizedJob } from "@/lib/jobs/types";

function jobMeta(job: NormalizedJob): string[] {
  return [locationLabel(job.locationRaw, job.locationType), job.employmentType !== "Unknown" ? job.employmentType : "", job.salary, job.experience].filter(Boolean);
}

function CompanyJobRows({ jobs }: { jobs: NormalizedJob[] }) {
  if (jobs.length === 0) return (
    <Empty className="company-jobs-empty">
      <EmptyHeader>
        <EmptyMedia variant="icon"><BriefcaseBusinessIcon /></EmptyMedia>
        <EmptyTitle>No open roles</EmptyTitle>
        <EmptyDescription>This company does not have an active role in the latest scan.</EmptyDescription>
      </EmptyHeader>
    </Empty>
  );
  return (
    <div className="company-job-list">
      {jobs.map((job) => (
        <Card key={job.id} size="sm" className="company-job-row">
          <CardHeader>
            <CardDescription>Added {formatRelativeDate(job.firstSeenAt)}</CardDescription>
            <CardTitle><Link href={jobPath(job)}>{job.title}</Link></CardTitle>
          </CardHeader>
          <CardContent>
            <div className="company-job-meta">{jobMeta(job).map((item) => <Badge key={item} variant="secondary">{item}</Badge>)}</div>
            {job.descriptionSnippet ? <CardDescription className="company-job-summary">{job.descriptionSnippet}</CardDescription> : null}
          </CardContent>
          <CardFooter>
            <Button size="lg" render={<Link href={jobPath(job)} />}>Apply</Button>
          </CardFooter>
        </Card>
      ))}
    </div>
  );
}

export async function CompanyProfile({ company, tab = "company" }: { company: CompanyRecord; tab?: "company" | "jobs" }) {
  const result = await queryJobs({ company: company.slug, limit: 50 });
  const profile = company.profile;
  const description = profile?.description || profile?.sourceDescription || "";
  return (
    <PageShell>
      <main id="main-content" className="page-width page-main company-page">
        <Breadcrumb className="breadcrumbs">
          <BreadcrumbList>
            <BreadcrumbItem><BreadcrumbLink render={<Link href="/" />}>Home</BreadcrumbLink></BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem><BreadcrumbLink render={<Link href="/companies" />}>Companies</BreadcrumbLink></BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem><BreadcrumbPage>{company.name}</BreadcrumbPage></BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
        <header className="company-profile-heading">
          <CompanyMark name={company.name} logoUrl={profile?.logoUrl} size="lg" />
          <div><h1>{company.name}</h1><p>{profile?.tagline || `${company.name} company profile and open roles.`}</p></div>
        </header>
        <div className="profile-layout">
          <div className="profile-content">
            <Tabs defaultValue={tab} className="profile-tabs">
              <div className="company-tab-bar">
                <TabsList variant="line"><TabsTrigger value="company">Company</TabsTrigger><TabsTrigger value="jobs">Jobs <Badge variant="secondary">{result.total}</Badge></TabsTrigger></TabsList>
                {company.websiteUrl ? <Button variant="link" render={<a href={company.websiteUrl} target="_blank" rel="noreferrer" />}>Website</Button> : null}
              </div>
              <Separator />
              <TabsContent value="company" className="company-tab-content">
                <section className="company-about"><h2>About {company.name}</h2>{description ? <p>{description}</p> : <p className="placeholder-copy">A reviewed company introduction has not been added yet.</p>}</section>
                <section className="company-jobs-section">
                  <div className="company-section-heading"><div><p className="eyebrow">Recent openings</p><h2>Jobs at {company.name}</h2></div>{result.total > 0 ? <Link href={`/jobs/${company.slug}?tab=jobs`}>View all jobs</Link> : null}</div>
                  <CompanyJobRows jobs={result.jobs.slice(0, 5)} />
                </section>
              </TabsContent>
              <TabsContent value="jobs" className="company-tab-content">
                <section className="company-jobs-section all-company-jobs"><div className="company-section-heading"><div><p className="eyebrow">All openings</p><h2>{result.total} open {result.total === 1 ? "role" : "roles"}</h2></div></div><CompanyJobRows jobs={result.jobs} /></section>
              </TabsContent>
            </Tabs>
          </div>
          <aside className="profile-aside">
            <Card className="company-facts">
              <CardHeader>
                <CompanyMark name={company.name} logoUrl={profile?.logoUrl} size="lg" />
                <CardTitle>{company.name}</CardTitle>
              </CardHeader>
              <CardContent>
                <dl><div><dt>Open roles</dt><dd>{result.total}</dd></div><div><dt>Career platform</dt><dd>{company.provider}</dd></div><div><dt>Scan status</dt><dd><Badge variant="secondary">{company.scanStatus}</Badge></dd></div></dl>
              </CardContent>
              <CardFooter className="company-social-links">
                {company.websiteUrl ? <Button variant="outline" size="icon" render={<a href={company.websiteUrl} target="_blank" rel="noreferrer" aria-label={`${company.name} website`} />}><GlobeIcon /></Button> : <Button variant="outline" size="icon" disabled aria-label="Website unavailable"><GlobeIcon /></Button>}
                {company.linkedinUrl ? <Button variant="outline" size="icon" render={<a href={company.linkedinUrl} target="_blank" rel="noreferrer" aria-label={`${company.name} on LinkedIn`} />}><NetworkIcon /></Button> : <Button variant="outline" size="icon" disabled aria-label="LinkedIn unavailable"><NetworkIcon /></Button>}
                {company.canonicalCareersUrl ? <Button variant="outline" size="icon" render={<a href={company.canonicalCareersUrl} target="_blank" rel="noreferrer" aria-label={`${company.name} careers`} />}><BriefcaseBusinessIcon /></Button> : <Button variant="outline" size="icon" disabled aria-label="Careers page unavailable"><BriefcaseBusinessIcon /></Button>}
              </CardFooter>
            </Card>
            <Card className="company-contacts">
              <CardHeader><CardTitle><UsersIcon /> Contacts</CardTitle></CardHeader>
              <CardContent>{profile?.contacts?.length ? <div>{profile.contacts.map((contact) => <Button key={contact.url} variant="ghost" render={<a href={contact.url} target="_blank" rel="noreferrer" />}><span>{contact.name}</span><NetworkIcon data-icon="inline-end" /></Button>)}</div> : <Empty><EmptyHeader><EmptyTitle>No contacts added</EmptyTitle><EmptyDescription>Contact links can be added from the admin workspace.</EmptyDescription></EmptyHeader></Empty>}</CardContent>
            </Card>
          </aside>
        </div>
      </main>
    </PageShell>
  );
}
