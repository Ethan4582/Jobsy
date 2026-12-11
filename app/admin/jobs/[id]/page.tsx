import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeftIcon, ExternalLinkIcon, RotateCcwIcon } from "lucide-react";
import { requireAdmin } from "@/lib/admin-auth";
import { getCompanyBySlug, getJobById } from "@/lib/jobs/repository";
import { listOverrides } from "@/lib/admin/store";
import { getIssueQueue } from "@/lib/admin/feedback";
import { jobFields, jobFieldValue } from "@/lib/jobs/overrides";
import { jobPath } from "@/lib/jobs/presentation";
import { resetField, saveJob, setJobOpenState } from "@/app/admin/actions";
import { CompanyMark } from "@/components/company-mark";
import { Button } from "@/components/ui/button";
import { RecordEditor, type EditorGroup } from "@/components/admin/record-editor";
import { dateTime, PageHeader, Panel, StatusPill, timeAgo } from "@/components/admin/ui";

export const metadata = { title: "Edit job" };

const groups: EditorGroup[] = [
  { title: "Listing", fields: [{ key: "title", wide: true }, { key: "status" }, { key: "roleCategory" }, { key: "family" }, { key: "specialization" }, { key: "department", wide: true }] },
  { title: "Location & terms", fields: [{ key: "employmentType" }, { key: "locationType" }, { key: "locationRaw", wide: true, hint: "Shown on job cards. Separate several places with “ · ”." }, { key: "country" }, { key: "experience", hint: "For example “3–5 years”." }, { key: "salary", wide: true }] },
  { title: "Links & dates", fields: [{ key: "applyUrl", wide: true }, { key: "jobUrl", wide: true }, { key: "publishedAt", hint: "The date the company posted the role." }] },
  { title: "Description", fields: [{ key: "description", tall: true, hint: "Markdown. Rendered on the public job page." }] },
];

export default async function AdminJobEditPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const id = decodeURIComponent((await params).id);
  const job = await getJobById(id);
  if (!job) notFound();
  const [company, overrides, issues] = await Promise.all([
    getCompanyBySlug(job.companySlug), listOverrides({ recordType: "job", recordId: job.id }), getIssueQueue(),
  ]);
  const values = Object.fromEntries(jobFields.map((field) => [field.key, jobFieldValue(job, field.key)]));
  const visibleEdits = overrides.filter((row) => jobFields.some((field) => field.key === row.field));
  const labels = new Map(jobFields.map((field) => [field.key, field.label]));
  const reports = issues.filter((issue) => issue.jobId === job.id);

  return (
    <>
      <Link href="/admin/jobs" className="adm-back"><ArrowLeftIcon aria-hidden="true" />All jobs</Link>
      <PageHeader
        title={<span className="adm-entity-head"><CompanyMark name={job.companyName} logoUrl={company?.profile?.logoUrl} /><span>{job.title}</span></span>}
        description={<span className="adm-title-meta"><Link href={`/admin/companies/${job.companySlug}`}>{job.companyName}</Link><StatusPill status={job.status} /><span>First seen {timeAgo(job.firstSeenAt)}</span></span>}
        actions={<>
          <Button variant="outline" render={<Link href={jobPath(job)} target="_blank" />}><ExternalLinkIcon aria-hidden="true" />View listing</Button>
          <form action={setJobOpenState}>
            <input type="hidden" name="id" value={job.id} />
            <input type="hidden" name="status" value={job.status === "open" ? "closed" : "open"} />
            <Button type="submit" variant={job.status === "open" ? "outline" : "default"}>{job.status === "open" ? "Close role" : "Reopen role"}</Button>
          </form>
        </>}
      />
      <div className="adm-grid adm-grid-editor">
        <Panel title="Job details">
          <RecordEditor action={saveJob} idName="id" idValue={job.id} fields={[...jobFields]} groups={groups} values={values} edited={visibleEdits.map((row) => row.field)} />
        </Panel>
        <div className="adm-stack">
          <Panel title="Edits" info="Fields you changed. They stay in place when the scanner runs again.">
            {visibleEdits.length ? (
              <ul className="adm-edits">
                {visibleEdits.map((row) => (
                  <li key={row.field}>
                    <div><strong>{labels.get(row.field)}</strong><p title={row.value}>{row.value || "Empty"}</p><small>{timeAgo(row.updatedAt)}</small></div>
                    <form action={resetField}>
                      <input type="hidden" name="recordType" value="job" />
                      <input type="hidden" name="recordId" value={job.id} />
                      <input type="hidden" name="field" value={row.field} />
                      <button className="adm-row-link" data-icon type="submit" aria-label={`Revert ${labels.get(row.field)} to the scanned value`} title="Revert to scanned value"><RotateCcwIcon aria-hidden="true" /></button>
                    </form>
                  </li>
                ))}
              </ul>
            ) : <p className="adm-empty-line">No manual edits. Values come straight from the company’s careers page.</p>}
          </Panel>
          <Panel title="Source">
            <dl className="adm-facts">
              <div><dt>Platform</dt><dd>{job.provider}</dd></div>
              <div><dt>Source ID</dt><dd className="adm-num">{job.externalId}</dd></div>
              <div><dt>First seen</dt><dd>{dateTime(job.firstSeenAt)}</dd></div>
              <div><dt>Last seen</dt><dd>{dateTime(job.lastSeenAt)}</dd></div>
              {job.closedAt ? <div><dt>Closed</dt><dd>{dateTime(job.closedAt)}</dd></div> : null}
              <div><dt>Original listing</dt><dd><a href={job.jobUrl} target="_blank" rel="noreferrer">Open source</a></dd></div>
            </dl>
          </Panel>
          <Panel title="Visitor flags">
            {reports.length ? (
              <ul className="adm-edits">
                {reports.map((issue) => (
                  <li key={issue.id}><div><strong>{issue.reasons.join(", ") || "Remark"}</strong><p>{issue.description || "No details"}</p><small>{timeAgo(issue.createdAt)}</small></div><StatusPill status={issue.status} /></li>
                ))}
              </ul>
            ) : <p className="adm-empty-line">No visitor has flagged this role.</p>}
          </Panel>
        </div>
      </div>
    </>
  );
}
