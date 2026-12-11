import { getSiteOrigin } from "@/lib/site-origin";
import { JobShare } from "@/components/job-share";
import Link from "next/link";
import { LinkIcon, SquareArrowOutUpRightIcon } from "lucide-react";
import { LinkedInMark } from "@/components/brand-icons";
import { CompanyMark } from "@/components/company-mark";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { getCompanyLocations } from "@/lib/jobs/repository";
import { companyPath } from "@/lib/jobs/presentation";
import type { CompanyRecord } from "@/lib/jobs/types";

export async function CompanyHeading({ company, headingLevel = "h1", share }: { company: CompanyRecord; headingLevel?: "h1" | "h2"; share?: { url: string; text: string } }) {
  const Heading = headingLevel;
  const origin = await getSiteOrigin();
  const shareData = share || { url: `${origin}${companyPath(company.slug)}`, text: [company.name, company.profile?.tagline, `${company.openRoleCount} open roles`].filter(Boolean).join(" · ") };
  return <header className="company-profile-heading">
    <CompanyMark name={company.name} logoUrl={company.profile?.logoUrl} size="lg" />
    <div><div className="company-heading-title"><Heading><Link href={companyPath(company.slug)}>{company.name}</Link></Heading><JobShare {...shareData} /></div>{company.profile?.tagline ? <p>{company.profile.tagline}</p> : null}</div>
  </header>;
}

export async function CompanyInfo({ company, jobId }: { company: CompanyRecord; jobId?: string }) {
  const locations = await getCompanyLocations(company.slug);
  const links = [
    { label: "Website", url: company.websiteUrl, Icon: LinkIcon },
    { label: "LinkedIn", url: company.linkedinUrl, Icon: LinkedInMark },
    { label: "Careers", url: company.canonicalCareersUrl || company.careersUrl, Icon: SquareArrowOutUpRightIcon },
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
      {company.profile?.contacts?.length ? (
        <CardContent className="company-contacts">
          <h3>People to reach</h3>
          <ul>{company.profile.contacts.map(contact => (
            <li key={contact.url}>
              <a href={contact.url} target="_blank" rel="noreferrer" aria-label={`${contact.name}${contact.role ? `, ${contact.role}` : ""} on LinkedIn`}>
                <span className="company-contact-name"><strong>{contact.name}</strong>{contact.role ? <small>{contact.role}</small> : null}</span>
                <LinkedInMark className="company-contact-linkedin" aria-hidden="true" />
              </a>
            </li>
          ))}</ul>
        </CardContent>
      ) : null}
      <CardFooter className="company-info-footer"><div className="company-info-links">{links.map(({ label, url, Icon }) => <a key={label} href={url} target="_blank" rel="noreferrer" aria-label={`${company.name} ${label}`} title={label} data-link={label.toLowerCase()}><Icon aria-hidden="true" /></a>)}</div>{jobId ? null : <Button variant="outline" className="raise-issue-button" render={<Link href={`/issue?${new URLSearchParams({ company: company.slug })}`} />}>Raise an issue</Button>}</CardFooter>
    </Card>
  </>;
}
