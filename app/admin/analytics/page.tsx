import { DownloadIcon } from "lucide-react";
import { requireAdmin } from "@/lib/admin-auth";
import { getAdminJobs, getCompanies } from "@/lib/jobs/repository";
import { getFeatureQueue, getIssueQueue, getSubmissionQueue } from "@/lib/admin/feedback";
import { boardHealth, roleTrend, scanHealth, shares, windowKpi, type TrendRange, requestTime } from "@/lib/admin/analytics";
import { Button } from "@/components/ui/button";
import { BreakdownBars, ColumnBars, Delta, KpiCard, Meter, PageHeader, Panel, PixelTrend, Segmented, timeAgo } from "@/components/admin/ui";

export const metadata = { title: "Analytics" };

const ranges: Record<TrendRange, { label: string; count: number; unit: string }> = {
  daily: { label: "Daily", count: 30, unit: "day" },
  weekly: { label: "Weekly", count: 16, unit: "week" },
  monthly: { label: "Monthly", count: 12, unit: "month" },
};

export default async function AdminAnalyticsPage({ searchParams }: { searchParams: Promise<{ range?: string }> }) {
  await requireAdmin();
  const { range: raw } = await searchParams;
  const range: TrendRange = raw === "daily" || raw === "monthly" ? raw : "weekly";
  const [jobs, companies, issues, submissions, features] = await Promise.all([getAdminJobs(), getCompanies(), getIssueQueue(), getSubmissionQueue(), getFeatureQueue()]);
  const now = requestTime();
  const open = jobs.filter((job) => job.status === "open");
  const health = boardHealth(jobs, now);
  const added = windowKpi(jobs.map((job) => job.firstSeenAt), now);
  const posted = windowKpi(open.map((job) => job.publishedAt).filter(Boolean), now);
  const trend = roleTrend(jobs, range, ranges[range].count, now);
  const closures = roleTrend(jobs, "weekly", 12, now).map((bucket) => ({ label: bucket.label, value: bucket.closed }));
  const postedByMonth = roleTrend(open.filter((job) => job.publishedAt).map((job) => ({ ...job, firstSeenAt: job.publishedAt, status: "open" as const })), "monthly", 12, now)
    .map((bucket) => ({ label: bucket.label, value: bucket.added }));
  const scans = scanHealth(companies);
  const topCompanies = [...companies].filter((company) => company.openRoleCount > 0).sort((a, b) => b.openRoleCount - a.openRoleCount).slice(0, 8);
  const topTotal = companies.reduce((sum, company) => sum + company.openRoleCount, 0);
  const feedbackTotal = issues.length + submissions.length + features.length;

  return (
    <>
      <PageHeader
        eyebrow="Main menu"
        title="Analytics"
        description="How the board is moving: what arrives, what closes, where roles are, and how complete listings are. Built from scan data, so no visitor tracking is involved."
        actions={<Button render={<a href="/admin/export/jobs" download />}><DownloadIcon aria-hidden="true" />Export CSV</Button>}
      />
      <div className="adm-kpi-grid">
        <KpiCard label="Open roles" value={health.open} unit="roles" spark={added.spark} footer={<><span>{companies.filter((c) => c.openRoleCount > 0).length} hiring companies</span><Delta value={added.value} previous={added.previous} suffix="new" /></>} />
        <KpiCard label="Posted this week" value={posted.value} unit="by companies" spark={posted.spark} footer={<Delta value={posted.value} previous={posted.previous} />} />
        <KpiCard label="Median listing age" value={health.medianAgeDays ?? "—"} unit="days on Jobsy" footer={<span>{health.closed} roles closed in total</span>} />
        <KpiCard label="Salary disclosed" value={`${Math.round(health.salaryDisclosed * 100)}%`} unit="of open roles" footer={<span>{Math.round(health.remote * 100)}% remote · {Math.round(health.experienceListed * 100)}% list experience</span>} />
      </div>

      <div className="adm-grid adm-grid-main">
        <Panel title="Roles added" info="Roles first seen by the scanner per period" actions={<Segmented label="Trend range" items={(Object.keys(ranges) as TrendRange[]).map((key) => ({ label: ranges[key].label, href: `/admin/analytics?range=${key}`, active: key === range }))} />}>
          <div className="adm-trend-summary">
            <p><span className="adm-muted">Added in view</span><strong className="adm-num">{trend.reduce((sum, bucket) => sum + bucket.added, 0)}</strong></p>
            <p><span className="adm-muted">Closed in view</span> <strong className="adm-num">{trend.reduce((sum, bucket) => sum + bucket.closed, 0)}</strong></p>
          </div>
          <PixelTrend buckets={trend} caption={`Roles added and closed per ${ranges[range].unit}`} />
        </Panel>
        <Panel title="Listing quality" info="Share of open roles that include each detail">
          <Meter label="Salary disclosed" value={health.salaryDisclosed} hint="Roles with any pay range." />
          <Meter label="Experience listed" value={health.experienceListed} hint="Roles with a years-of-experience requirement." />
          <Meter label="Remote" value={health.remote} hint="Roles marked fully remote." />
        </Panel>
      </div>

      <div className="adm-grid adm-grid-halves">
        <Panel title="Posting dates" info="Open roles by the month the company posted them">
          <ColumnBars items={postedByMonth} unit="Open roles" />
        </Panel>
        <Panel title="Closures" info="Roles that disappeared from a careers page, per week">
          <ColumnBars items={closures} unit="Closed" />
        </Panel>
      </div>

      <div className="adm-grid adm-grid-thirds">
        <Panel title="Role category"><BreakdownBars items={shares(open.map((job) => job.roleCategory), 7)} hrefFor={(label) => label === "Other" ? undefined : `/admin/jobs?category=${encodeURIComponent(label)}&status=open`} /></Panel>
        <Panel title="Country"><BreakdownBars items={shares(open.map((job) => job.country), 7)} /></Panel>
        <Panel title="Workplace"><BreakdownBars items={shares(open.map((job) => job.locationType), 4)} /></Panel>
        <Panel title="Employment type"><BreakdownBars items={shares(open.map((job) => job.employmentType), 4)} /></Panel>
        <Panel title="Source platform"><BreakdownBars items={shares(open.map((job) => job.provider), 6, [])} /></Panel>
        <Panel title="Top hiring companies">
          <BreakdownBars items={topCompanies.map((company) => ({ label: company.name, value: company.openRoleCount, share: topTotal ? company.openRoleCount / topTotal : 0 }))} hrefFor={(label) => { const company = topCompanies.find((c) => c.name === label); return company ? `/admin/companies/${company.slug}` : undefined; }} />
        </Panel>
      </div>

      <div className="adm-grid adm-grid-halves">
        <Panel title="Scan health">
          <dl className="adm-stat-list">
            <div><dt>Healthy</dt><dd>{scans.ok}</dd></div>
            <div><dt>Empty</dt><dd>{scans.empty}</dd></div>
            <div><dt>Failed</dt><dd>{scans.failed}</dd></div>
            <div><dt>Last scan</dt><dd style={{ fontSize: 15 }}>{scans.lastScannedAt ? timeAgo(scans.lastScannedAt, now) : "—"}</dd></div>
          </dl>
        </Panel>
        <Panel title="Visitor feedback" info="Everything submitted through the public forms">
          <dl className="adm-stat-list">
            <div><dt>Flags</dt><dd>{issues.length}</dd></div>
            <div><dt>Suggestions</dt><dd>{submissions.length}</dd></div>
            <div><dt>Ideas</dt><dd>{features.length}</dd></div>
            <div><dt>Open</dt><dd>{issues.filter((i) => i.status === "open").length + submissions.filter((s) => s.status === "pending").length + features.filter((f) => f.status === "new").length}<small className="adm-muted" style={{ fontSize: 12 }}> / {feedbackTotal}</small></dd></div>
          </dl>
          <div style={{ marginTop: 18 }}>
            <BreakdownBars items={shares(issues.flatMap((issue) => issue.reasons.length ? issue.reasons : ["Remark"]), 4, [])} empty="No flags received yet." />
          </div>
        </Panel>
      </div>
    </>
  );
}
