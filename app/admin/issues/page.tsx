import Link from "next/link";
import { CheckIcon, DownloadIcon, ExternalLinkIcon, FlagIcon, RotateCcwIcon, Trash2Icon, XIcon } from "lucide-react";
import { requireAdmin } from "@/lib/admin-auth";
import { getIssueQueue } from "@/lib/admin/feedback";
import { issueReasonLabels, issueReasons } from "@/lib/issues";
import { getAdminJobs } from "@/lib/jobs/repository";
import { companyPath } from "@/lib/jobs/presentation";
import { removeFeedback, updateIssue } from "@/app/admin/actions";
import { Button } from "@/components/ui/button";
import { dateTime, EmptyState, PageHeader, Segmented, StatusPill, timeAgo } from "@/components/admin/ui";

export const metadata = { title: "Flags & reports" };

type Params = { status?: string; type?: string };

export default async function AdminIssuesPage({ searchParams }: { searchParams: Promise<Params> }) {
  await requireAdmin();
  const params = await searchParams;
  const status = params.status === "resolved" || params.status === "dismissed" || params.status === "all" ? params.status : "open";
  const reason = issueReasons.find((value) => value === params.type);
  const [all, jobs] = await Promise.all([getIssueQueue(), getAdminJobs()]);
  const jobsById = new Map(jobs.map((job) => [job.id, job]));
  const byStatus = all.filter((issue) => status === "all" || issue.status === status);
  const issues = reason ? byStatus.filter((issue) => issue.reasons.includes(reason)) : byStatus;
  const href = (patch: Params) => {
    const next = new URLSearchParams(Object.entries({ status, type: reason, ...patch }).filter(([key, value]) => value && !(key === "status" && value === "open")) as Array<[string, string]>).toString();
    return next ? `/admin/issues?${next}` : "/admin/issues";
  };

  return (
    <>
      <PageHeader
        eyebrow="Inbox"
        title="Flags & reports"
        description="Reports visitors file from job and company pages: expired roles, broken links, and anything else. Close the role in one step when a report checks out."
        actions={<Button variant="outline" render={<a href="/admin/export/issues" download />}><DownloadIcon aria-hidden="true" />Export CSV</Button>}
      />
      <div className="adm-toolbar">
        <Segmented label="Report status" items={(["open", "resolved", "dismissed", "all"] as const).map((value) => ({
          label: value === "all" ? "All" : value.charAt(0).toUpperCase() + value.slice(1),
          href: href({ status: value }),
          active: status === value,
          count: value === "all" ? all.length : all.filter((issue) => issue.status === value).length,
        }))} />
        <Segmented label="Reason" items={[{ label: "Any reason", href: href({ type: "" }), active: !reason }, ...issueReasons.map((value) => ({
          label: value, href: href({ type: value }), active: reason === value, count: byStatus.filter((issue) => issue.reasons.includes(value)).length,
        }))]} />
      </div>
      <div className="adm-feed">
        {issues.map((issue) => {
          const job = issue.jobId ? jobsById.get(issue.jobId) : undefined;
          const canClose = job?.status === "open" && issue.status === "open";
          return (
            <article key={issue.id} className="adm-card" data-muted={issue.status !== "open"}>
              <div className="adm-card-head">
                <div>
                  <h2 className="adm-card-title">{job ? <Link href={`/admin/jobs/${encodeURIComponent(job.id)}`}>{issue.jobTitle || job.title}</Link> : issue.jobTitle || issue.companyName || "General report"}</h2>
                  <p className="adm-card-meta">
                    <span className="adm-reasons">{(issue.reasons.length ? issue.reasons : ["Remark"]).map((value) => <span key={value} className="adm-tag">{issueReasonLabels[value as keyof typeof issueReasonLabels] ?? value}</span>)}</span>
                    {issue.companySlug ? <Link href={`/admin/companies/${issue.companySlug}`}>{issue.companyName}</Link> : null}
                    {job ? <span>Role is {job.status}</span> : issue.jobId ? <span>Role no longer tracked</span> : null}
                    <time dateTime={issue.createdAt} title={dateTime(issue.createdAt)}>{timeAgo(issue.createdAt)}</time>
                  </p>
                </div>
                <StatusPill status={issue.status} />
              </div>
              <dl className="adm-issue-context">
                {issue.jobUrl ? <div><dt>Reported link</dt><dd><a href={issue.jobUrl} target="_blank" rel="noreferrer noopener">{issue.jobUrl}<ExternalLinkIcon aria-hidden="true" /></a></dd></div> : null}
                {issue.pageUrl ? <div><dt>Jobsy page</dt><dd><Link href={issue.pageUrl} target="_blank">{issue.pageUrl}</Link></dd></div> : null}
                {issue.jobId ? <div><dt>Job ID</dt><dd><code>{issue.jobId}</code></dd></div> : null}
                {issue.companyName ? <div><dt>Company</dt><dd>{issue.companySlug ? <Link href={`/admin/companies/${issue.companySlug}`}>{issue.companyName}</Link> : issue.companyName}{issue.companySlug ? <code>{issue.companySlug}</code> : null}</dd></div> : null}
              </dl>
              {issue.description ? <p className="adm-card-body">{issue.description}</p> : null}
              {issue.note ? <p className="adm-card-note">Admin note: {issue.note}</p> : null}
              <div className="adm-card-actions">
                {issue.status === "open" ? (
                  <form action={updateIssue}>
                    <input type="hidden" name="id" value={issue.id} />
                    <input className="adm-note-input" name="note" maxLength={500} placeholder="Optional note for your records" aria-label="Admin note" />
                    <button className="adm-btn" data-variant={canClose ? undefined : "primary"} type="submit" name="status" value="resolved"><CheckIcon aria-hidden="true" />Resolve</button>
                    {canClose ? <button className="adm-btn" data-variant="primary" type="submit" name="closeJob" value={job!.id}><CheckIcon aria-hidden="true" />Close role & resolve</button> : null}
                    <button className="adm-btn" type="submit" name="status" value="dismissed"><XIcon aria-hidden="true" />Dismiss</button>
                    <input type="hidden" name="status" value="resolved" />
                  </form>
                ) : (
                  <form action={updateIssue}>
                    <input type="hidden" name="id" value={issue.id} />
                    <button className="adm-btn" type="submit" name="status" value="open"><RotateCcwIcon aria-hidden="true" />Reopen</button>
                  </form>
                )}
                <span className="adm-spacer" />
                {issue.companySlug ? <Link className="adm-btn" data-variant="ghost" href={companyPath(issue.companySlug)} target="_blank">View on Jobsy</Link> : null}
                <form action={removeFeedback}>
                  <input type="hidden" name="kind" value="issue" />
                  <input type="hidden" name="id" value={issue.id} />
                  <button className="adm-btn" data-variant="danger" type="submit" aria-label="Delete report permanently"><Trash2Icon aria-hidden="true" />Delete</button>
                </form>
              </div>
            </article>
          );
        })}
        {!issues.length ? (
          <div className="adm-card"><EmptyState icon={FlagIcon} title={status === "open" ? "Inbox zero" : "Nothing here"} description={status === "open" ? "No open flags. Reports from the “Raise an issue” form will land here." : "No reports match this view."} /></div>
        ) : null}
      </div>
    </>
  );
}
