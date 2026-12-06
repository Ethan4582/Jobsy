import { compactSalary } from "@/lib/jobs/salary";
import { BookmarkButton } from "@/components/bookmark-button";
import { bookmarkData } from "@/lib/bookmarks";
import Link from "next/link";
import { CompanyMark } from "@/components/company-mark";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { formatRelativeDate } from "@/lib/jobs/format";
import { companyPath, jobPath, locationLabel } from "@/lib/jobs/presentation";
import type { CompanyRecord, NormalizedJob } from "@/lib/jobs/types";

export function JobRow({
  job,
  company,
  compactCompany = false,
  showBookmark = true,
}: {
  job: NormalizedJob;
  company?: CompanyRecord;
  compactCompany?: boolean;
  showBookmark?: boolean;
}) {
  const location = locationLabel(job.locationRaw, job.locationType);
  const meta = [
    job.employmentType !== "Unknown" ? job.employmentType : "",
    job.family || "",
    job.specialization || (job.roleCategory !== "Software Engineering" ? job.roleCategory : ""),
    compactSalary(job.salary || ""),
    job.experience,
    location,
    job.locationType !== "Unknown" && !location.toLowerCase().includes(job.locationType.toLowerCase()) ? job.locationType : "",
  ].filter(Boolean);

  const sourceDate = job.publishedAt || job.firstSeenAt;
  const sourceDateLabel = job.publishedAt ? "Posted" : "Added to Jobsy";

  return (
    <Card size="sm" className="job-card" data-compact-company={compactCompany}>
      <CardHeader className="job-card-header">
        <CompanyMark
          name={job.companyName}
          logoUrl={company?.profile?.logoUrl}
          size="lg"
        />
        <CardDescription className="job-card-body">
          {!compactCompany ? <div className="job-card-company-line">
            <Link href={companyPath(job.companySlug)}>{job.companyName}</Link>
            {company?.profile?.tagline ? (
              <>
                <span aria-hidden="true">•</span>
                <span className="job-card-tagline">{company.profile.tagline}</span>
              </>
            ) : null}

          </div> : null}
          <CardTitle className="job-card-title">
            <Link href={jobPath(job)}>{job.title}</Link>
          </CardTitle>
          {meta.length ? (
            <ul className="job-card-meta" aria-label="Job details">
              {meta.map((label, index) => <li key={`${index}-${label}`}>{label}</li>)}
            </ul>
          ) : null}
        </CardDescription>
        <CardAction className="job-card-action"><div className="job-action-controls">{showBookmark ? <BookmarkButton entry={bookmarkData(job, company)} /> : null}
          <div className="job-apply-date"><Button className="apply-button" size="lg" render={<Link href={jobPath(job)} />}>
            Apply
          </Button>
          <time dateTime={sourceDate} title={`${sourceDateLabel}: ${new Date(sourceDate).toLocaleDateString("en", { month: "short", day: "numeric", year: "numeric" })}`}>{sourceDateLabel} {formatRelativeDate(sourceDate)}</time></div></div>
        </CardAction>
      </CardHeader>
    </Card>
  );
}
