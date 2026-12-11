import Link from "next/link";
import { DownloadIcon, HistoryIcon, RotateCcwIcon } from "lucide-react";
import { requireAdmin } from "@/lib/admin-auth";
import { listOverrides } from "@/lib/admin/store";
import { fieldFor } from "@/lib/jobs/overrides";
import { getAdminJobs, getCompanies } from "@/lib/jobs/repository";
import { resetField } from "@/app/admin/actions";
import { Button } from "@/components/ui/button";
import { EmptyState, PageHeader, Panel, Segmented, timeAgo } from "@/components/admin/ui";

export const metadata = { title: "Edit history" };

export default async function AdminEditsPage({ searchParams }: { searchParams: Promise<{ type?: string }> }) {
  await requireAdmin();
  const { type: raw } = await searchParams;
  const type = raw === "job" || raw === "company" ? raw : undefined;
  const [all, jobs, companies] = await Promise.all([listOverrides(), getAdminJobs(), getCompanies()]);
  const visible = all.filter((row) => fieldFor(row.recordType, row.field));
  const rows = visible.filter((row) => !type || row.recordType === type);
  const jobTitles = new Map(jobs.map((job) => [job.id, `${job.title} · ${job.companyName}`]));
  const companyNames = new Map(companies.map((company) => [company.slug, company.name]));
  const local = process.env.NODE_ENV === "development";

  return (
    <>
      <PageHeader
        eyebrow="Content"
        title="Edit history"
        description={`Every field you changed by hand. Edits win over scanned values on every scan. Reverting ${local ? "restores the scanned value immediately" : "returns the field to the scanned value on the next scan"}.`}
        actions={<Button variant="outline" render={<a href="/admin/export/edits" download />}><DownloadIcon aria-hidden="true" />Export CSV</Button>}
      />
      <div className="adm-toolbar">
        <Segmented label="Record type" items={[
          { label: "All", href: "/admin/edits", active: !type, count: visible.length },
          { label: "Jobs", href: "/admin/edits?type=job", active: type === "job", count: visible.filter((row) => row.recordType === "job").length },
          { label: "Companies", href: "/admin/edits?type=company", active: type === "company", count: visible.filter((row) => row.recordType === "company").length },
        ]} />
      </div>
      <Panel flush>
        {rows.length ? (
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead><tr><th>Record</th><th>Field</th><th>Value</th><th>Changed</th><th><span className="sr-only">Actions</span></th></tr></thead>
              <tbody>
                {rows.map((row) => {
                  const name = row.recordType === "job" ? jobTitles.get(row.recordId) : companyNames.get(row.recordId);
                  const href = row.recordType === "job" ? `/admin/jobs/${encodeURIComponent(row.recordId)}` : `/admin/companies/${row.recordId}`;
                  return (
                    <tr key={`${row.recordType}:${row.recordId}:${row.field}`}>
                      <td><div className="adm-cell-entity"><span><Link href={href}>{name || row.recordId}</Link><small>{row.recordType === "job" ? "Job" : "Company"}</small></span></div></td>
                      <td>{fieldFor(row.recordType, row.field)?.label}</td>
                      <td><span className="adm-clamp" title={row.value}>{row.value || <span className="adm-muted">Empty</span>}</span></td>
                      <td className="adm-num adm-muted">{timeAgo(row.updatedAt)}</td>
                      <td className="adm-cell-actions">
                        <form action={resetField}>
                          <input type="hidden" name="recordType" value={row.recordType} />
                          <input type="hidden" name="recordId" value={row.recordId} />
                          <input type="hidden" name="field" value={row.field} />
                          <button className="adm-row-link" type="submit"><RotateCcwIcon aria-hidden="true" />&nbsp;Revert</button>
                        </form>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : <EmptyState icon={HistoryIcon} title="No edits yet" description="Change any job or company field and it will be listed here." />}
      </Panel>
    </>
  );
}
