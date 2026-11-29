import Link from "next/link";
import { ArrowUpRightIcon, MapPinIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { CompanyMark } from "@/components/company-mark";
import { formatRelativeDate } from "@/lib/jobs/format";
import type { NormalizedJob } from "@/lib/jobs/types";

interface JobRowProps {
  job: NormalizedJob;
  websiteUrl?: string;
}

export function JobRow({ job, websiteUrl }: JobRowProps) {
  const date = job.publishedAt || job.firstSeenAt;

  return (
    <article className="group border-b first:border-t">
      <Link
        href={`/jobs/${job.id}`}
        className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] gap-3 py-5 focus-visible:outline-offset-4 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:items-center sm:gap-4"
      >
        <CompanyMark name={job.companyName} websiteUrl={websiteUrl} size="lg" />
        <div className="min-w-0">
          <div className="flex min-w-0 items-start gap-2">
            <h3 className="min-w-0 break-words font-display text-base font-bold leading-snug tracking-tight group-hover:text-primary">
              {job.title}
            </h3>
            <ArrowUpRightIcon aria-hidden="true" className="mt-1 shrink-0 text-muted-foreground group-hover:text-primary" />
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            {job.companyName} · {job.locationRaw} · {job.employmentType}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <Badge variant="secondary">{job.roleCategory}</Badge>
            {job.locationType !== "Unknown" ? (
              <Badge variant="outline"><MapPinIcon data-icon="inline-start" />{job.locationType}</Badge>
            ) : null}
          </div>
        </div>
        <time dateTime={date} className="col-start-2 whitespace-nowrap text-sm tabular-nums text-muted-foreground sm:col-start-auto sm:self-start">
          {formatRelativeDate(date)}
        </time>
      </Link>
    </article>
  );
}
