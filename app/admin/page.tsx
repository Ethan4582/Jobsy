import Link from "next/link";
import { AlertTriangleIcon, ArrowRightIcon, DownloadIcon, FlagIcon, LightbulbIcon, SendIcon } from "lucide-react";
import { requireAdmin } from "@/lib/admin-auth";
import { getAdminJobs, getCompanies } from "@/lib/jobs/repository";
import { getFeatureQueue, getIssueQueue, getSubmissionQueue } from "@/lib/admin/feedback";
import { boardHealth, compactNumber, roleTrend, scanHealth, shares, windowKpi, type TrendRange, requestTime } from "@/lib/admin/analytics";
import { CompanyMark } from "@/components/company-mark";
import { Button } from "@/components/ui/button";
import { BreakdownBars, Delta, KpiCard, PageHeader, Panel, PixelTrend, Segmented, StatusPill, timeAgo } from "@/components/admin/ui";

export const metadata = { title: "Overview" };

const ranges: Record<TrendRange, { label: string; count: number }> = {
  daily: { label: "Daily", count: 30 },
  weekly: { label: "Weekly", count: 16 },
  monthly: { label: "Monthly", count: 12 },
};

export default async function AdminOverviewPage({ searchParams }: { searchParams: Promise<{ range?: string }> }) {
  await requireAdmin();
  const { range: rawRange } = await searchParams;
  const range: TrendRange = rawRange === "daily" || rawRange === "monthly" ? rawRange : "weekly";
  const [jobs, companies, issues, submissions, features] = await Promise.all([
    getAdminJobs(), getCompanies(), getIssueQueue(), getSubmissionQueue(), getFeatureQueue(),
  ]);
  const now = requestTime();
  const logos = new Map(companies.map((company) => [company.slug, company.profile?.logoUrl]));
  const health = boardHealth(jobs, now);
  const added = windowKpi(jobs.map((job) => job.firstSeenAt), now);
  const closed = windowKpi(jobs.filter((job) => job.status === "closed").map((job) => job.closedAt), now);
  const inbox = [...issues.map((row) => row.createdAt), ...submissions.map((row) => row.submittedAt), ...features.map((row) => row.createdAt)];
  const received = windowKpi(inbox, now);
  const openIssues = issues.filter((issue) => issue.status === "open");
  const pending = submissions.filter((row) => row.status === "pending");
  const newIdeas = features.filter((row) => row.status === "new");
  const scans = scanHealth(companies);
  const trend = roleTrend(jobs, range, ranges[range].count, now);
  const recent = jobs.slice(0, 8);
  const today = new Date(now).toLocaleDateString("en", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" });

  return (
    <>
      <PageHeader
        eyebrow={today}
        title="Welcome back"
        description="Everything on the board at a glance: new roles, closures, visitor flags, and scan health."
        actions={<>
          <Button variant="outline" render={<Link href="/admin/reports" />}>Reports</Button>
          <Button render={<a href="/admin/export/jobs" download />}><DownloadIcon aria-hidden="true" />Export CSV</Button>
        </>}
      />

      <div className="adm-kpi-grid">
        <KpiCard label="Open roles" value={compactNumber(health.open)} unit="roles" spark={added.spark} href="/admin/jobs?status=open"
          footer={<><span>{companies.filter((company) => company.openRoleCount > 0).length} hiring companies</span><span className="adm-muted">{health.closed} closed</span></>} />
        <KpiCard label="Added this week" value={added.value} unit="new" spark={added.spark} href="/admin/jobs"
          footer={<Delta value={added.value} previous={added.previous} />} />
        <KpiCard label="Closed this week" value={closed.value} unit="closed" spark={closed.spark} href="/admin/jobs?status=closed"
          footer={<Delta value={closed.value} previous={closed.previous} />} />
        <KpiCard label="Inbox" value={openIssues.length + pending.length + newIdeas.length} unit="to review" spark={received.spark} href="/admin/issues"
          footer={<><span>{received.value} received this week</span></>} />
      </div>

      <div className="adm-grid adm-grid-main">
        <Panel
          title="Roles added"
          info="New roles first seen by the scanner in each period"
          actions={<Segmented label="Trend range" items={(Object.keys(ranges) as TrendRange[]).map((key) => ({ label: ranges[key].label, href: `/admin?range=${key}`, active: key === range }))} />}
        >
          <div className="adm-trend-summary">
            <p><span className="adm-muted">Total in view</span><strong className="adm-num">{trend.reduce((sum, bucket) => sum + bucket.added, 0)}</strong></p>
            <p className="adm-legend"><span><i data-series="added" />Added</span><span className="adm-muted">Hover a column for closures</span></p>
          </div>
          <PixelTrend buckets={trend} caption={`Roles added per ${range === "daily" ? "day" : range === "weekly" ? "week" : "month"}`} />
        </Panel>
        <Panel title="Role mix" info="Share of open roles by category" actions={<Link className="adm-link" href="/admin/analytics">Details<ArrowRightIcon aria-hidden="true" /></Link>}>
          <BreakdownBars items={shares(jobs.filter((job) => job.status === "open").map((job) => job.roleCategory), 6)} hrefFor={(label) => label === "Other" ? undefined : `/admin/jobs?category=${encodeURIComponent(label)}`} />
        </Panel>
      </div>

      <div className="adm-grid adm-grid-main">
        <Panel title="Recently added" flush actions={<Link className="adm-link" href="/admin/jobs">All jobs<ArrowRightIcon aria-hidden="true" /></Link>}>
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead><tr><th>Role</th><th>Category</th><th>Status</th><th>First seen</th><th><span className="sr-only">Actions</span></th></tr></thead>
              <tbody>
                {recent.map((job) => (
                  <tr key={job.id}>
                    <td><div className="adm-cell-entity"><CompanyMark name={job.companyName} logoUrl={logos.get(job.companySlug)} size="sm" /><span><Link href={`/admin/jobs/${encodeURIComponent(job.id)}`}>{job.title}</Link><small>{job.companyName}</small></span></div></td>
                    <td>{job.roleCategory}</td>
                    <td><StatusPill status={job.status} /></td>
                    <td className="adm-num adm-muted">{timeAgo(job.firstSeenAt, now)}</td>
                    <td className="adm-cell-actions"><Link className="adm-row-link" href={`/admin/jobs/${encodeURIComponent(job.id)}`}>Edit</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
        <Panel title="Needs attention">
          <ul className="adm-attention">
            <li><Link href="/admin/issues"><span className="adm-attention-icon"><FlagIcon aria-hidden="true" /></span><span><strong>{openIssues.length} open flags</strong><small>{openIssues[0] ? `Latest: ${openIssues[0].jobTitle || openIssues[0].companyName || "General"} · ${timeAgo(openIssues[0].createdAt, now)}` : "No visitor reports waiting"}</small></span><ArrowRightIcon aria-hidden="true" /></Link></li>
            <li><Link href="/admin/submissions"><span className="adm-attention-icon"><SendIcon aria-hidden="true" /></span><span><strong>{pending.length} company suggestions</strong><small>{pending[0] ? `Latest: ${pending[0].companyName}` : "Nothing pending"}</small></span><ArrowRightIcon aria-hidden="true" /></Link></li>
            <li><Link href="/admin/features"><span className="adm-attention-icon"><LightbulbIcon aria-hidden="true" /></span><span><strong>{newIdeas.length} new feature ideas</strong><small>{newIdeas[0] ? newIdeas[0].title : "All ideas triaged"}</small></span><ArrowRightIcon aria-hidden="true" /></Link></li>
            <li><Link href="/admin/logs?type=scan"><span className="adm-attention-icon" data-tone={scans.failed ? "bad" : undefined}><AlertTriangleIcon aria-hidden="true" /></span><span><strong>{scans.failed} failed {scans.failed === 1 ? "scan" : "scans"}</strong><small>{scans.lastScannedAt ? `Last scan ${timeAgo(scans.lastScannedAt, now)}` : "No scans recorded"}</small></span><ArrowRightIcon aria-hidden="true" /></Link></li>
          </ul>
        </Panel>
      </div>
    </>
  );
}
