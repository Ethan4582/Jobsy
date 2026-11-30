import Link from "next/link";
import { ArrowUpRightIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { CompanyMark } from "@/components/company-mark";
import { formatRelativeDate } from "@/lib/jobs/format";
import { companyPath, jobPath, locationLabel } from "@/lib/jobs/presentation";
import type { NormalizedJob } from "@/lib/jobs/types";

export function JobRow({ job, logoUrl }: { job: NormalizedJob; logoUrl?: string }) {
  return <article className="group grid min-w-0 grid-cols-[auto_minmax(0,1fr)] gap-3 border-b py-5 first:border-t sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:gap-4">
    <Link href={companyPath(job.companySlug)} aria-label={job.companyName + " company profile"}><CompanyMark name={job.companyName} logoUrl={logoUrl} size="lg" /></Link>
    <div className="min-w-0">
      <Link href={companyPath(job.companySlug)} className="text-sm text-muted-foreground hover:text-primary hover:underline">{job.companyName}</Link>
      <h3 className="mt-1 break-words font-display text-base font-bold leading-snug tracking-tight"><Link href={jobPath(job)} className="hover:text-primary">{job.title}<ArrowUpRightIcon aria-hidden="true" className="ml-1 inline size-4 text-muted-foreground" /></Link></h3>
      <p className="mt-2 text-sm text-muted-foreground">{[locationLabel(job.locationRaw, job.locationType), job.employmentType !== "Unknown" ? job.employmentType : "", job.salary].filter(Boolean).join(" · ")}</p>
      <div className="mt-2"><Badge variant="secondary">{job.roleCategory}</Badge></div>
    </div>
    <time dateTime={job.firstSeenAt} title="First found by Jobsy" className="col-start-2 whitespace-nowrap text-xs tabular-nums text-muted-foreground sm:col-start-auto">Added {formatRelativeDate(job.firstSeenAt).toLowerCase()}</time>
  </article>;
}
