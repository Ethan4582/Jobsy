import Link from "next/link";
import { Building2Icon, DownloadIcon, ExternalLinkIcon, SearchIcon } from "lucide-react";
import { requireAdmin } from "@/lib/admin-auth";
import { requestTime } from "@/lib/admin/analytics";
import { getAdminJobs, getCompanies } from "@/lib/jobs/repository";
import { listOverrides } from "@/lib/admin/store";
import { companyPath } from "@/lib/jobs/presentation";
import { CompanyMark } from "@/components/company-mark";
import { Button } from "@/components/ui/button";
import { EmptyState, PageHeader, Panel, Segmented, StatusPill, timeAgo } from "@/components/admin/ui";

export const metadata = { title: "Companies" };

type Params = { q?: string; scan?: string };

export default async function AdminCompaniesPage({ searchParams }: { searchParams: Promise<Params> }) {
  await requireAdmin();
  const params = await searchParams;
  const value = (params.q || "").trim();
  const scan = params.scan === "ok" || params.scan === "empty" || params.scan === "failed" ? params.scan : "";
  const [companies, jobs, overrides] = await Promise.all([getCompanies(), getAdminJobs(), listOverrides({ recordType: "company" })]);
  const edited = new Set(overrides.map((row) => row.recordId));
  const closed = new Map<string, number>();
  for (const job of jobs) if (job.status === "closed") closed.set(job.companySlug, (closed.get(job.companySlug) || 0) + 1);
  const searched = companies.filter((company) => `${company.name} ${company.provider} ${company.slug}`.toLowerCase().includes(value.toLowerCase()));
  const rows = searched.filter((company) => !scan || company.scanStatus === scan);
  const href = (patch: Params) => {
    const next = new URLSearchParams(Object.entries({ ...params, ...patch }).filter(([, v]) => v) as Array<[string, string]>).toString();
    return next ? `/admin/companies?${next}` : "/admin/companies";
  };
  const now = requestTime();

  return (
    <>
      <PageHeader
        eyebrow="Content"
        title="Companies"
        description="Company profiles, links, logos, and scan health. Open a company to edit how it appears across Jobsy."
        actions={<Button render={<a href="/admin/export/companies" download />}><DownloadIcon aria-hidden="true" />Export CSV</Button>}
      />
      <form className="adm-toolbar" action="/admin/companies">
        <Segmented label="Scan status" items={[
          { label: "All", href: href({ scan: "" }), active: !scan, count: searched.length },
          { label: "Healthy", href: href({ scan: "ok" }), active: scan === "ok", count: searched.filter((c) => c.scanStatus === "ok").length },
          { label: "Empty", href: href({ scan: "empty" }), active: scan === "empty", count: searched.filter((c) => c.scanStatus === "empty").length },
          { label: "Failed", href: href({ scan: "failed" }), active: scan === "failed", count: searched.filter((c) => c.scanStatus === "failed").length },
        ]} />
        {scan ? <input type="hidden" name="scan" value={scan} /> : null}
        <div className="adm-field-inline">
          <SearchIcon aria-hidden="true" />
          <input className="adm-input" type="search" name="q" defaultValue={value} placeholder="Company or platform…" aria-label="Search companies" />
        </div>
        <Button type="submit" variant="outline">Search</Button>
      </form>
      <Panel flush>
        {rows.length ? (
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead><tr><th>Company</th><th>Platform</th><th>Open roles</th><th>Closed</th><th>Scan</th><th>Last scanned</th><th><span className="sr-only">Actions</span></th></tr></thead>
              <tbody>
                {rows.map((company) => (
                  <tr key={company.slug}>
                    <td>
                      <div className="adm-cell-entity">
                        <CompanyMark name={company.name} logoUrl={company.profile?.logoUrl} size="sm" />
                        <span>
                          <Link href={`/admin/companies/${company.slug}`}>{company.name}</Link>
                          <small>{company.profile?.tagline ? <span className="adm-clamp">{company.profile.tagline}</span> : "No tagline"}{edited.has(company.slug) ? <> <span className="adm-tag" data-accent>Edited</span></> : null}</small>
                        </span>
                      </div>
                    </td>
                    <td><span className="adm-tag">{company.provider}</span></td>
                    <td className="adm-num"><Link href={`/admin/jobs?company=${company.slug}&status=open`}>{company.openRoleCount}</Link></td>
                    <td className="adm-num adm-muted">{closed.get(company.slug) || 0}</td>
                    <td><StatusPill status={company.scanStatus} /></td>
                    <td className="adm-num adm-muted">{company.lastScannedAt ? timeAgo(company.lastScannedAt, now) : "Never"}</td>
                    <td className="adm-cell-actions"><div>
                      <Link className="adm-row-link" href={`/admin/companies/${company.slug}`}>Edit</Link>
                      <Link className="adm-row-link" data-icon href={companyPath(company.slug)} target="_blank" aria-label={`View ${company.name} on Jobsy`}><ExternalLinkIcon aria-hidden="true" /></Link>
                    </div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState icon={Building2Icon} title="No matching companies" description={value ? `Nothing matches “${value}”.` : "No companies in this view."} action={<Link className="adm-link" href="/admin/companies">Clear filters</Link>} />
        )}
      </Panel>
    </>
  );
}
