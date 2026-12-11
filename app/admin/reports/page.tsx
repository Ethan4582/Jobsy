import { DownloadIcon } from "lucide-react";
import { requireAdmin } from "@/lib/admin-auth";
import { getAdminJobs, getCompanies } from "@/lib/jobs/repository";
import { getFeatureQueue, getIssueQueue, getSubmissionQueue } from "@/lib/admin/feedback";
import { listOverrides } from "@/lib/admin/store";
import { countBetween, shares, requestTime } from "@/lib/admin/analytics";
import { BreakdownBars, PageHeader, Panel, Segmented } from "@/components/admin/ui";

export const metadata = { title: "Reports & exports" };

const periods = [7, 30, 90] as const;
const DAY = 24 * 60 * 60 * 1000;
const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;

export default async function AdminReportsPage({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
  await requireAdmin();
  const { days: raw } = await searchParams;
  const days = periods.find((value) => String(value) === raw) || 30;
  const [jobs, companies, issues, submissions, features, overrides] = await Promise.all([
    getAdminJobs(), getCompanies(), getIssueQueue(), getSubmissionQueue(), getFeatureQueue(), listOverrides(),
  ]);
  const now = requestTime();
  const from = now - days * DAY;
  const inPeriod = (value: string) => { const at = Date.parse(value); return at >= from && at <= now; };
  const added = jobs.filter((job) => inPeriod(job.firstSeenAt));
  const closed = jobs.filter((job) => job.status === "closed" && inPeriod(job.closedAt));
  const flags = countBetween(issues.map((row) => row.createdAt), from, now + 1);
  const suggestions = countBetween(submissions.map((row) => row.submittedAt), from, now + 1);
  const ideas = countBetween(features.map((row) => row.createdAt), from, now + 1);
  const resolved = issues.filter((row) => row.status !== "open" && inPeriod(row.resolvedAt)).length;
  const byCompany = shares(added.map((job) => job.companyName), 6, []);
  const byCategory = shares(added.map((job) => job.roleCategory), 6);
  const hiring = companies.filter((company) => company.openRoleCount > 0).length;
  const format = (time: number) => new Date(time).toLocaleDateString("en", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
  const summary = [
    `Jobsy report · ${format(from)} – ${format(now)}`,
    "",
    `• ${plural(added.length, "role")} added, ${closed.length} closed (net ${added.length - closed.length >= 0 ? "+" : ""}${added.length - closed.length})`,
    `• ${plural(jobs.filter((job) => job.status === "open").length, "open role")} across ${hiring} ${hiring === 1 ? "company" : "companies"} today`,
    byCompany.length ? `• Most new roles: ${byCompany.slice(0, 3).map((row) => `${row.label} (${row.value})`).join(", ")}` : "• No new roles in this period",
    byCategory.length ? `• Top categories: ${byCategory.slice(0, 3).map((row) => `${row.label} (${row.value})`).join(", ")}` : "",
    `• Inbox: ${plural(flags, "flag")} (${resolved} resolved), ${plural(suggestions, "company suggestion")}, ${plural(ideas, "feature idea")}`,
  ].filter((line) => line !== "").join("\n");

  const exports = [
    { href: `/admin/export/jobs?since=${days}`, title: `Roles added in the last ${days} days`, description: "Title, company, category, location, pay, status, and dates.", count: added.length },
    { href: "/admin/export/jobs?status=open", title: "All open roles", description: "The live board as a spreadsheet.", count: jobs.filter((job) => job.status === "open").length },
    { href: "/admin/export/jobs", title: "Every tracked role", description: "Open and closed roles the scanner still keeps.", count: jobs.length },
    { href: "/admin/export/companies", title: "Companies", description: "Profiles, links, platforms, and scan status.", count: companies.length },
    { href: "/admin/export/issues", title: "Flags & reports", description: "Visitor reports with triage status and notes.", count: issues.length },
    { href: "/admin/export/submissions", title: "Company suggestions", description: "Everything sent through “Help us grow”.", count: submissions.length },
    { href: "/admin/export/feature-requests", title: "Feature requests", description: "Ideas with their roadmap status.", count: features.length },
    { href: "/admin/export/edits", title: "Edit history", description: "Every manual field edit.", count: overrides.length },
  ];

  return (
    <>
      <PageHeader
        eyebrow="Main menu"
        title="Reports & exports"
        description="A period summary you can paste anywhere, plus CSV exports of every dataset. Exports stay behind admin sign-in."
        actions={<Segmented label="Report period" items={periods.map((value) => ({ label: `${value} days`, href: `/admin/reports?days=${value}`, active: value === days }))} />}
      />
      <dl className="adm-stat-list">
        <div><dt>Roles added</dt><dd>{added.length}</dd></div>
        <div><dt>Roles closed</dt><dd>{closed.length}</dd></div>
        <div><dt>Net change</dt><dd>{added.length - closed.length >= 0 ? "+" : ""}{added.length - closed.length}</dd></div>
        <div><dt>Flags</dt><dd>{flags}</dd></div>
        <div><dt>Suggestions</dt><dd>{suggestions}</dd></div>
        <div><dt>Ideas</dt><dd>{ideas}</dd></div>
      </dl>
      <div className="adm-grid adm-grid-main" style={{ alignItems: "start" }}>
        <div className="adm-stack">
          <Panel title="Summary" info="Plain-text summary for notes, email, or chat">
            <pre className="adm-code" style={{ marginTop: 0 }}>{summary}</pre>
          </Panel>
          <div className="adm-grid adm-grid-halves" style={{ marginTop: 0 }}>
            <Panel title="New roles by company"><BreakdownBars items={byCompany} empty="No roles added in this period." /></Panel>
            <Panel title="New roles by category"><BreakdownBars items={byCategory} empty="No roles added in this period." /></Panel>
          </div>
        </div>
        <Panel title="Exports" info="CSV files open in any spreadsheet app">
          <ul className="adm-exports">
            {exports.map((item) => (
              <li key={item.href}>
                <div><strong>{item.title}</strong><p>{item.description} <span className="adm-num">{plural(item.count, "row")}</span></p></div>
                <a className="adm-row-link" data-icon href={item.href} download aria-label={`Download ${item.title} as CSV`}><DownloadIcon aria-hidden="true" /></a>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </>
  );
}
