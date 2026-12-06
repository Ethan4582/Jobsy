import Link from "next/link";
import { CompanyMark } from "@/components/company-mark";
import { Badge } from "@/components/ui/badge";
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
}: {
  job: NormalizedJob;
  company?: CompanyRecord;
}) {
  const metadata = [
    job.employmentType !== "Unknown" ? job.employmentType : "",
    job.department && job.department !== "Unknown" ? job.department : "",
    job.roleCategory !== "Software Engineering" ? job.roleCategory : "",
    job.salary,
    locationLabel(job.locationRaw, job.locationType),
  ].filter(
    (value, index, values) =>
      Boolean(value) &&
      values.findIndex(
        (candidate) => candidate.toLowerCase() === value.toLowerCase(),
      ) === index,
  );
  const sourceDate = job.publishedAt || job.firstSeenAt;
  const sourceDateLabel = job.publishedAt ? "Posted" : "Added to Jobsy";

  return (
    <Card size="sm" className="job-card">
      <CardHeader className="job-card-header">
        <CompanyMark
          name={job.companyName}
          logoUrl={company?.profile?.logoUrl}
          size="lg"
        />
        <CardDescription className="job-card-body">
          <div className="job-card-company-line">
            <Link href={companyPath(job.companySlug)}>{job.companyName}</Link>
            {company?.profile?.tagline ? (
              <>
                <span aria-hidden="true">•</span>
                <span>{company.profile.tagline}</span>
              </>
            ) : null}
            <time dateTime={sourceDate} title={sourceDateLabel}>
              ({formatRelativeDate(sourceDate).toLowerCase()})
            </time>
          </div>
          <CardTitle className="job-card-title">
            <Link href={jobPath(job)}>{job.title}</Link>
          </CardTitle>
          {metadata.length ? (
            <div className="job-card-metadata" aria-label="Job details">
              {metadata.map((item) => (
                <Badge key={item} variant="secondary">
                  {item}
                </Badge>
              ))}
            </div>
          ) : null}
        </CardDescription>
        <CardAction className="job-card-action">
          <Button size="lg" render={<Link href={jobPath(job)} />}>
            Apply
          </Button>
        </CardAction>
      </CardHeader>
    </Card>
  );
}
