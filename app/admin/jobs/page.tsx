import Link from "next/link";
import { BriefcaseBusinessIcon, DownloadIcon, ExternalLinkIcon, SearchIcon } from "lucide-react";
import { requireAdmin } from "@/lib/admin-auth";
import { requestTime } from "@/lib/admin/analytics";
import { getAdminJobs, getCompanies } from "@/lib/jobs/repository";
import { listOverrides } from "@/lib/admin/store";
import { jobPath } from "@/lib/jobs/presentation";
import { roleCategories } from "@/lib/jobs/overrides";
import { setJobOpenState } from "@/app/admin/actions";
import { CompanyMark } from "@/components/company-mark";
import { Button } from "@/components/ui/button";
import { EmptyState, PageHeader, Pager, Panel, Segmented, StatusPill, timeAgo } from "@/components/admin/ui";

export const metadata = { title: "Jobs" };

const PAGE_SIZE = 25;
type Params = { q?: string; status?: string; category?: string; company?: string; page?: string };

function hrefWith(params: Params, patch: Partial<Params>) {
  const next = new URLSearchParams();
  for (const [key, value] of Object.entries({ ...params, ...patch })) if (value) next.set(key, value);
  const query = next.toString();
  return query ? `/admin/jobs?${query}` : "/admin/jobs";
}

export default async function AdminJobsPage({ searchParams }: { searchParams: Promise<Params> }) {
  await requireAdmin();
  const params = await searchParams;
  const q = (params.q || "").trim().toLowerCase();
  const status = params.status === "open" || params.status === "closed" || params.status === "edited" ? params.status : "";
  const [jobs, companies, overrides] = await Promise.all([getAdminJobs(), getCompanies(), listOverrides({ recordType: "job" })]);
  const edited = new Set(overrides.map((row) => row.recordId));
  const logos = new Map(companies.map((company) => [company.slug, company.profile?.logoUrl]));
  const matches = (job: (typeof jobs)[number]) =>
    (!q || `${job.title} ${job.companyName} ${job.roleCategory} ${job.locationRaw} ${job.department}`.toLowerCase().includes(q)) &&
    (!params.category || job.roleCategory === params.category) &&
    (!params.company || job.companySlug === params.company);
  const scoped = jobs.filter(matches);
  const filtered = scoped.filter((job) => !status || (status === "edited" ? edited.has(job.id) : job.status === status));
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const page = Math.min(pageCount, Math.max(1, Number(params.page) || 1));
  const rows = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const now = requestTime();
  const exportHref = `/admin/export/jobs${status === "open" || status === "closed" ? `?status=${status}` : ""}`;

  return (
    <>
      <PageHeader
        eyebrow="Content"
        title="Jobs"
        description="Every role the scanner has seen. Edit any field, close listings that are gone, or reopen ones closed by mistake. Edits survive future scans."
        actions={<Button render={<a href={exportHref} download />}><DownloadIcon aria-hidden="true" />Export CSV</Button>}
      />
      <form className="adm-toolbar" action="/admin/jobs">
        <Segmented label="Job status" items={[
          { label: "All", href: hrefWith(params, { status: "", page: "" }), active: !status, count: scoped.length },
          { label: "Open", href: hrefWith(params, { status: "open", page: "" }), active: status === "open", count: scoped.filter((job) => job.status === "open").length },
          { label: "Closed", href: hrefWith(params, { status: "closed", page: "" }), active: status === "closed", count: scoped.filter((job) => job.status === "closed").length },
          { label: "Edited", href: hrefWith(params, { status: "edited", page: "" }), active: status === "edited", count: scoped.filter((job) => edited.has(job.id)).length },
        ]} />
        {status ? <input type="hidden" name="status" value={status} /> : null}
        <div className="adm-field-inline">
          <SearchIcon aria-hidden="true" />
          <input className="adm-input" type="search" name="q" defaultValue={params.q || ""} placeholder="Title, company, location…" aria-label="Search jobs" />
        </div>
        <select className="adm-select" name="category" defaultValue={params.category || ""} aria-label="Role category">
          <option value="">All categories</option>
          {roleCategories.map((category) => <option key={category} value={category}>{category}</option>)}
        </select>
        <select className="adm-select" name="company" defaultValue={params.company || ""} aria-label="Company">
          <option value="">All companies</option>
          {[...companies].sort((a, b) => a.name.localeCompare(b.name)).map((company) => <option key={company.slug} value={company.slug}>{company.name}</option>)}
        </select>
        <Button type="submit" variant="outline">Apply</Button>
      </form>

      <Panel flush>
        {rows.length ? (
          <>
            <div className="adm-table-wrap">
              <table className="adm-table">
                <thead><tr><th>Role</th><th>Category</th><th>Location</th><th>Status</th><th>First seen</th><th><span className="sr-only">Actions</span></th></tr></thead>
                <tbody>
                  {rows.map((job) => (
                    <tr key={job.id}>
                      <td>
                        <div className="adm-cell-entity">
                          <CompanyMark name={job.companyName} logoUrl={logos.get(job.companySlug)} size="sm" />
                          <span>
                            <Link href={`/admin/jobs/${encodeURIComponent(job.id)}`}>{job.title}</Link>
                            <small>{job.companyName}{edited.has(job.id) ? <> · <span className="adm-tag" data-accent>Edited</span></> : null}</small>
                          </span>
                        </div>
                      </td>
                      <td>{job.roleCategory}</td>
                      <td><span className="adm-clamp">{job.locationRaw || job.locationType}</span></td>
                      <td><StatusPill status={job.status} /></td>
                      <td className="adm-num adm-muted" title={job.firstSeenAt}>{timeAgo(job.firstSeenAt, now)}</td>
                      <td className="adm-cell-actions">
                        <div>
                          <Link className="adm-row-link" href={`/admin/jobs/${encodeURIComponent(job.id)}`}>Edit</Link>
                          <form action={setJobOpenState}>
                            <input type="hidden" name="id" value={job.id} />
                            <input type="hidden" name="status" value={job.status === "open" ? "closed" : "open"} />
                            <button className="adm-row-link" type="submit">{job.status === "open" ? "Close" : "Reopen"}</button>
                          </form>
                          <Link className="adm-row-link" data-icon href={jobPath(job)} target="_blank" aria-label={`View ${job.title} on Jobsy`}><ExternalLinkIcon aria-hidden="true" /></Link>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pager page={page} pageCount={pageCount} total={filtered.length} label="roles" hrefFor={(next) => hrefWith(params, { page: String(next) })} />
          </>
        ) : (
          <EmptyState icon={BriefcaseBusinessIcon} title="No roles match" description="Try a different search, status, or category." action={<Link className="adm-link" href="/admin/jobs">Clear filters</Link>} />
        )}
      </Panel>
    </>
  );
}
