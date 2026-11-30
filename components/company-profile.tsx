import Link from "next/link";
import { ExternalLinkIcon } from "lucide-react";
import { CompanyMark } from "./company-mark";
import { JobList } from "./job-list";
import { PageShell } from "./page-shell";
import { Button } from "./ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "./ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "./ui/tabs";
import { Badge } from "./ui/badge";
import { queryJobs } from "@/lib/jobs/repository";
import type { CompanyRecord } from "@/lib/jobs/types";

export async function CompanyProfile({ company }: { company: CompanyRecord }) {
  const result = await queryJobs({ company: company.slug, limit: 50 });
  const profile = company.profile;
  const description = profile?.description || profile?.sourceDescription || "";
  const links = [{ label: "Website", url: company.websiteUrl }, { label: "LinkedIn", url: company.linkedinUrl }, { label: "Careers", url: company.canonicalCareersUrl }].filter((item) => item.url);
  return <PageShell><main className="mx-auto w-full max-w-6xl px-4 pt-10 sm:px-6 sm:pt-14">
    <Link href="/companies" className="text-sm text-muted-foreground hover:text-primary">← All companies</Link>
    <div className="mt-8 grid min-w-0 gap-10 lg:grid-cols-[minmax(0,1fr)_17rem] lg:gap-12">
      <div className="min-w-0">
        <header className="flex items-start gap-4 pb-8"><CompanyMark name={company.name} logoUrl={profile?.logoUrl} size="lg" /><div className="min-w-0"><h1 className="font-display text-3xl font-bold tracking-tight">{company.name}</h1>{profile?.tagline ? <p className="mt-2 leading-relaxed text-muted-foreground">{profile.tagline}</p> : null}<div className="mt-3"><Badge variant="secondary">{result.total} open {result.total === 1 ? "role" : "roles"}</Badge></div></div></header>
        <Tabs defaultValue="jobs"><TabsList variant="line"><TabsTrigger value="company">Company</TabsTrigger><TabsTrigger value="jobs">Jobs <span className="tabular-nums">{result.total}</span></TabsTrigger></TabsList>
          <TabsContent value="company" className="mt-7"><h2 className="font-display text-xl font-bold">About {company.name}</h2>{description ? <p className="mt-4 max-w-prose whitespace-pre-line text-base leading-8 text-foreground/90">{description}</p> : <p className="mt-4 text-sm text-muted-foreground">A company introduction hasn’t been added yet.</p>}</TabsContent>
          <TabsContent value="jobs" className="mt-6">
            {description ? <p className="mb-7 max-w-prose text-sm leading-7 text-muted-foreground">{profile?.description || (description.length <= 500 ? description : "")}</p> : null}
            <div className="mb-4 flex items-center justify-between gap-3"><h2 className="font-display text-xl font-bold">Open roles</h2><Button variant="ghost" size="sm" render={<Link href={`/jobs?company=${encodeURIComponent(company.slug)}`} />}>Search roles</Button></div>
            <JobList jobs={result.jobs} companies={[company]} />
            {result.total > result.jobs.length ? <p className="mt-5 text-sm text-muted-foreground">Showing {result.jobs.length} of {result.total} roles. <Link className="text-primary hover:underline" href={`/jobs?company=${encodeURIComponent(company.slug)}`}>Browse all roles</Link></p> : null}
          </TabsContent>
        </Tabs>
      </div>
      <aside className="flex h-fit flex-col gap-6 lg:sticky lg:top-6">
        <Card><CardHeader><CardTitle>{company.name}</CardTitle></CardHeader><CardContent className="flex flex-col gap-4">{links.map((link) => <a key={link.label} href={link.url} target="_blank" rel="noreferrer" className="flex items-center justify-between text-sm text-primary hover:underline">{link.label}<ExternalLinkIcon className="size-4" /></a>)}</CardContent></Card>
        {profile?.contacts?.length ? <Card><CardHeader><CardTitle>Contacts</CardTitle></CardHeader><CardContent className="flex flex-col gap-5">{profile.contacts.map((contact) => <a key={contact.url} href={contact.url} target="_blank" rel="noreferrer" className="text-sm hover:text-primary"><span className="font-medium">{contact.name} ↗</span>{contact.role ? <span className="mt-1 block text-muted-foreground">{contact.role}</span> : null}</a>)}</CardContent></Card> : null}
      </aside>
    </div>
  </main></PageShell>;
}
