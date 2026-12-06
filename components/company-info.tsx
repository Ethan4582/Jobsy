import Link from "next/link";
import { LinkIcon, PanelsTopLeftIcon, UsersIcon } from "lucide-react";
import { LinkedInMark } from "@/components/brand-icons";
import { CompanyMark } from "@/components/company-mark";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { getCompanyLocations } from "@/lib/jobs/repository";
import { companyPath } from "@/lib/jobs/presentation";
import type { CompanyRecord } from "@/lib/jobs/types";

export function CompanyHeading({ company, headingLevel = "h1" }: { company: CompanyRecord; headingLevel?: "h1" | "h2" }) {
  const Heading = headingLevel;
  return <header className="company-profile-heading">
    <CompanyMark name={company.name} logoUrl={company.profile?.logoUrl} size="lg" />
    <div><Heading><Link href={companyPath(company.slug)}>{company.name}</Link></Heading>{company.profile?.tagline ? <p>{company.profile.tagline}</p> : null}</div>
  </header>;
}

export async function CompanyInfo({ company, jobId }: { company: CompanyRecord; jobId?: string }) {
  const locations = await getCompanyLocations(company.slug);
  const links = [
    { label: "Website", url: company.websiteUrl, Icon: LinkIcon },
    { label: "LinkedIn", url: company.linkedinUrl, Icon: LinkedInMark },
    { label: "Careers", url: company.canonicalCareersUrl || company.careersUrl, Icon: PanelsTopLeftIcon },
  ].filter(link => link.url);
  return <>
    <Card className="company-info-card">
      <CardHeader>
        <CardTitle>{company.name}</CardTitle>
      </CardHeader>
      <CardContent><dl>
        <div><dt>Open jobs</dt><dd><Link className="company-open-jobs" href={`/companies/${encodeURIComponent(company.slug)}/jobs`} aria-label={`View all ${company.openRoleCount} open jobs at ${company.name}`}>{company.openRoleCount > 0 ? company.openRoleCount : "Not hiring"}</Link></dd></div>
        {locations.length ? <div><dt>Location</dt><dd>{[...new Set(locations)].slice(0, 3).join(" / ")}</dd></div> : null}

      </dl></CardContent>
      <CardFooter className="company-info-footer"><div className="company-info-links">{links.map(({ label, url, Icon }) => <a key={label} href={url} target="_blank" rel="noreferrer" aria-label={`${company.name} ${label}`} title={label}><Icon aria-hidden="true" /></a>)}</div><Button variant="outline" className="raise-issue-button" render={<Link href={`/issue?${new URLSearchParams({ company: company.slug, ...(jobId ? { job: jobId } : {}) })}`} />}>Raise an issue</Button></CardFooter>
    </Card>
    <Card className="company-contact-card">
      <CardHeader><CardTitle><UsersIcon aria-hidden="true" />Contacts</CardTitle></CardHeader>
      <CardContent>{company.profile?.contacts?.length ? <ul>{company.profile.contacts.map(contact => <li key={contact.url}><a href={contact.url} target="_blank" rel="noreferrer"><span className="contact-photo"><CompanyMark name={contact.name} logoUrl={contact.photoUrl} /></span><div><strong>{contact.name}</strong>{contact.role ? <span>{contact.role}</span> : null}</div><LinkedInMark className="contact-linkedin-icon" aria-hidden="true" /></a></li>)}</ul> : <p className="contact-empty">No contacts provided.</p>}</CardContent>
    </Card>
  </>;
}
