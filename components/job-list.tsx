import { BriefcaseBusinessIcon } from "lucide-react";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { JobRow } from "@/components/job-row";
import type { CompanyRecord, NormalizedJob } from "@/lib/jobs/types";

export function JobList({
  jobs,
  companies = [],
  compactCompany = false,
  showBookmark = true,
}: {
  jobs: NormalizedJob[];
  companies?: CompanyRecord[];
  compactCompany?: boolean;
  showBookmark?: boolean;
}) {
  if (jobs.length === 0) {
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <BriefcaseBusinessIcon />
          </EmptyMedia>
          <EmptyTitle>No matching roles</EmptyTitle>
          <EmptyDescription>
            Try a broader keyword or remove one of the filters.
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent />
      </Empty>
    );
  }

  const companyBySlug = new Map(companies.map((company) => [company.slug, company]));
  return (
    <div className="job-list">
      {jobs.map((job) => (
        <JobRow showBookmark={showBookmark} compactCompany={compactCompany} key={job.id} job={job} company={companyBySlug.get(job.companySlug)} />
      ))}
    </div>
  );
}
