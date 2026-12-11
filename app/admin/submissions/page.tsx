import Link from "next/link";
import { CheckIcon, DownloadIcon, ExternalLinkIcon, PlusIcon, RotateCcwIcon, SendIcon, Trash2Icon, XIcon } from "lucide-react";
import { requireAdmin } from "@/lib/admin-auth";
import { getSubmissionQueue } from "@/lib/admin/feedback";
import { isLocal } from "@/lib/admin/store";
import { getCompanies } from "@/lib/jobs/repository";
import { removeFeedback, updateSubmission } from "@/app/admin/actions";
import { Button } from "@/components/ui/button";
import { dateTime, EmptyState, PageHeader, Segmented, StatusPill, timeAgo } from "@/components/admin/ui";

export const metadata = { title: "Company suggestions" };

function host(value: string) {
  try {
    const url = new URL(value);
    return `${url.hostname.replace(/^www\./, "")}${url.pathname.replace(/\/$/, "")}`;
  } catch {
    return value;
  }
}

export default async function AdminSubmissionsPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requireAdmin();
  const { status: raw } = await searchParams;
  const status = raw === "added" || raw === "rejected" || raw === "all" ? raw : "pending";
  const [all, companies] = await Promise.all([getSubmissionQueue(), getCompanies()]);
  const rows = all.filter((row) => status === "all" || row.status === status);
  const local = isLocal();
  const tracked = new Set(companies.map((company) => company.name.toLowerCase()));

  return (
    <>
      <PageHeader
        eyebrow="Inbox"
        title="Company suggestions"
        description={local
          ? "Companies visitors asked Jobsy to track. “Add to sources” appends the company to data/companies.json so the next scan picks it up."
          : "Companies visitors asked Jobsy to track. Copy the source entry into your private data/companies.json, run a scan, then mark it added."}
        actions={<Button variant="outline" render={<a href="/admin/export/submissions" download />}><DownloadIcon aria-hidden="true" />Export CSV</Button>}
      />
      <div className="adm-toolbar">
        <Segmented label="Suggestion status" items={(["pending", "added", "rejected", "all"] as const).map((value) => ({
          label: value.charAt(0).toUpperCase() + value.slice(1),
          href: value === "pending" ? "/admin/submissions" : `/admin/submissions?status=${value}`,
          active: status === value,
          count: value === "all" ? all.length : all.filter((row) => row.status === value).length,
        }))} />
      </div>
      <div className="adm-feed">
        {rows.map((row) => {
          const entry = { name: row.companyName, slug: row.companyName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""), careersUrl: row.careersUrl, websiteUrl: /linkedin\.com/i.test(row.websiteOrLinkedinUrl) ? "" : row.websiteOrLinkedinUrl, linkedinUrl: /linkedin\.com/i.test(row.websiteOrLinkedinUrl) ? row.websiteOrLinkedinUrl : "" };
          return (
            <article key={row.id} className="adm-card" data-muted={row.status !== "pending"}>
              <div className="adm-card-head">
                <div>
                  <h2 className="adm-card-title">{row.companyName}</h2>
                  <p className="adm-card-meta">
                    <a href={row.careersUrl} target="_blank" rel="noreferrer">{host(row.careersUrl)}</a>
                    {row.websiteOrLinkedinUrl ? <a href={row.websiteOrLinkedinUrl} target="_blank" rel="noreferrer">{host(row.websiteOrLinkedinUrl)}</a> : null}
                    {tracked.has(row.companyName.toLowerCase()) ? <span className="adm-tag">Already tracked</span> : null}
                    <time dateTime={row.submittedAt} title={dateTime(row.submittedAt)}>{timeAgo(row.submittedAt)}</time>
                  </p>
                </div>
                <StatusPill status={row.status} />
              </div>
              {row.context ? <p className="adm-card-body">{row.context}</p> : null}
              {!local && row.status === "pending" ? (
                <details className="adm-details"><summary>Source entry for data/companies.json</summary><pre className="adm-code">{JSON.stringify(entry, null, 2)}</pre></details>
              ) : null}
              <div className="adm-card-actions">
                <form action={updateSubmission}>
                  <input type="hidden" name="id" value={row.id} />
                  {row.status === "pending" ? (
                    <>
                      {local ? <button className="adm-btn" data-variant="primary" type="submit" name="addToSources" value="1"><PlusIcon aria-hidden="true" />Add to sources</button> : null}
                      <button className="adm-btn" data-variant={local ? undefined : "primary"} type="submit" name="status" value="added"><CheckIcon aria-hidden="true" />Mark added</button>
                      <button className="adm-btn" type="submit" name="status" value="rejected"><XIcon aria-hidden="true" />Reject</button>
                      <input type="hidden" name="status" value="added" />
                    </>
                  ) : (
                    <button className="adm-btn" type="submit" name="status" value="pending"><RotateCcwIcon aria-hidden="true" />Move back to pending</button>
                  )}
                </form>
                <span className="adm-spacer" />
                <Link className="adm-btn" data-variant="ghost" href={row.careersUrl} target="_blank"><ExternalLinkIcon aria-hidden="true" />Careers page</Link>
                <form action={removeFeedback}>
                  <input type="hidden" name="kind" value="submission" />
                  <input type="hidden" name="id" value={row.id} />
                  <button className="adm-btn" data-variant="danger" type="submit" aria-label="Delete suggestion permanently"><Trash2Icon aria-hidden="true" />Delete</button>
                </form>
              </div>
            </article>
          );
        })}
        {!rows.length ? <div className="adm-card"><EmptyState icon={SendIcon} title={status === "pending" ? "No pending suggestions" : "Nothing here"} description="Suggestions from the “Help us grow” form appear here." /></div> : null}
      </div>
    </>
  );
}
