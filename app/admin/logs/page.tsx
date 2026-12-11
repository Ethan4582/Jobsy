import Link from "next/link";
import { AlertCircleIcon, AlertTriangleIcon, ListChecksIcon } from "lucide-react";
import { requireAdmin } from "@/lib/admin-auth";
import { adminIssueLabels, getAdminIssues, type AdminIssueCategory } from "@/lib/jobs/admin-issues";
import { getCompanies } from "@/lib/jobs/repository";
import { CompanyMark } from "@/components/company-mark";
import { EmptyState, PageHeader, Panel, Segmented, StatusPill } from "@/components/admin/ui";

export const metadata = { title: "Scan logs" };

interface Props { searchParams: Promise<{ type?: string | string[] }> }

export default async function AdminLogsPage({ searchParams }: Props) {
  await requireAdmin();
  const rawType = (await searchParams).type;
  const value = Array.isArray(rawType) ? rawType[0] : rawType;
  const selected = (Object.keys(adminIssueLabels) as AdminIssueCategory[]).find((key) => key === value);
  const companies = await getCompanies();
  const logos = new Map(companies.map((company) => [company.slug, company.profile?.logoUrl]));
  const allIssues = getAdminIssues(companies);
  const issues = selected ? allIssues.filter((issue) => issue.category === selected) : allIssues;

  return (
    <>
      <PageHeader eyebrow="System" title="Scan & content logs" description="Each row comes from current company data and points to a record that needs a human look: failed scans, missing logos, thin profiles, or broken links." />
      <div className="adm-toolbar">
        <Segmented label="Log categories" items={[
          { label: "All", href: "/admin/logs", active: !selected, count: allIssues.length },
          ...(Object.entries(adminIssueLabels) as Array<[AdminIssueCategory, string]>).map(([key, label]) => ({
            label, href: `/admin/logs?type=${key}`, active: selected === key, count: allIssues.filter((issue) => issue.category === key).length,
          })),
        ]} />
      </div>
      <Panel flush>
        {issues.length ? (
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead><tr><th>Finding</th><th>Company</th><th>Category</th><th>Severity</th><th><span className="sr-only">Actions</span></th></tr></thead>
              <tbody>
                {issues.map((issue) => (
                  <tr key={issue.id}>
                    <td><div className="adm-cell-entity"><span className="adm-attention-icon" data-tone={issue.severity === "error" ? "bad" : undefined}>{issue.severity === "error" ? <AlertCircleIcon aria-hidden="true" /> : <AlertTriangleIcon aria-hidden="true" />}</span><span><strong>{issue.title}</strong><small>{issue.detail}</small></span></div></td>
                    <td><div className="adm-cell-entity"><CompanyMark name={issue.companyName} logoUrl={logos.get(issue.companySlug)} size="sm" /><span><strong>{issue.companyName}</strong></span></div></td>
                    <td><span className="adm-tag">{adminIssueLabels[issue.category]}</span></td>
                    <td><StatusPill status={issue.severity} label={issue.severity === "error" ? "Error" : "Warning"} tone={issue.severity === "error" ? "bad" : "warn"} /></td>
                    <td className="adm-cell-actions"><Link className="adm-row-link" href={`/admin/companies/${issue.companySlug}`}>Fix</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <EmptyState icon={ListChecksIcon} title="All clear" description="No findings in this category." />}
      </Panel>
    </>
  );
}
