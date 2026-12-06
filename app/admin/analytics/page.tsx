import { getIssues } from "@/lib/issues";
import Link from "next/link";
import { companyPath } from "@/lib/jobs/presentation";
import { BarChart3Icon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";

export const dynamic = "force-dynamic";

const metrics = ["Unique visitors", "Job detail opens", "Company profile views"];

export default async function AdminAnalyticsPage() {
  const issues = await getIssues();
  return (
    <>
      <header className="admin-page-heading">
        <div>
          <p className="eyebrow">Cloudflare Web Analytics</p>
          <h1>Analytics</h1>
          <p>This is the planned local view. No analytics source is connected, so Jobsy does not display sample numbers.</p>
        </div>
        <Badge variant="secondary">Not connected</Badge>
      </header>
      <section className="admin-issues" aria-labelledby="issues-heading"><h2 id="issues-heading">Issues raised</h2><p>Latest {issues.length} reports (up to 100).</p>{issues.length ? <ul>{issues.map(issue => <li key={issue.id}><div><strong>{issue.companyName || "General issue"}</strong><time dateTime={issue.createdAt}>{new Date(issue.createdAt).toLocaleString("en")}</time></div>{issue.jobTitle ? <p><Link href={`/jobs/${encodeURIComponent(issue.jobId)}`}>{issue.jobTitle}</Link></p> : null}<p>{issue.reasons.join(" • ") || "Remark"}</p>{issue.description ? <p className="issue-remark">{issue.description}</p> : null}{issue.companySlug ? <Link href={companyPath(issue.companySlug)}>View company</Link> : null}</li>)}</ul> : <p>No issues have been raised yet.</p>}</section>
      <div className="analytics-metrics">
        {metrics.map((metric) => <Card key={metric}><CardHeader><CardDescription>{metric}</CardDescription><CardTitle>—</CardTitle></CardHeader><CardContent><p className="text-sm text-muted-foreground">Awaiting data source</p></CardContent></Card>)}
      </div>
      <Empty className="analytics-empty"><EmptyHeader><EmptyMedia variant="icon"><BarChart3Icon aria-hidden="true" /></EmptyMedia><EmptyTitle>Traffic history will appear here</EmptyTitle><EmptyDescription>After Cloudflare analytics is connected, this panel can show visits over time without adding event-heavy product tracking.</EmptyDescription></EmptyHeader></Empty>
    </>
  );
}
