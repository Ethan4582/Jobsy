import { BriefcaseBusinessIcon } from "lucide-react";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { JobRow } from "@/components/job-row";
import type { CompanyRecord, NormalizedJob } from "@/lib/jobs/types";

export function JobList({ jobs, companies = [] }: { jobs: NormalizedJob[]; companies?: CompanyRecord[] }) {
  if (jobs.length === 0) {
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyMedia variant="icon"><BriefcaseBusinessIcon /></EmptyMedia>
          <EmptyTitle>No matching roles</EmptyTitle>
          <EmptyDescription>Try a broader keyword or remove one of the filters.</EmptyDescription>
        </EmptyHeader>
        <EmptyContent />
      </Empty>
    );
  }

  const websites = new Map(companies.map((company) => [company.slug, company.websiteUrl]));
  return (
    <div>
      {jobs.map((job) => <JobRow key={job.id} job={job} websiteUrl={websites.get(job.companySlug)} />)}
    </div>
  );
}
