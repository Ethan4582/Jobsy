import Link from "next/link";
import { requireAdmin } from "@/lib/admin-auth";
import { getIssues, issueReasons } from "@/lib/issues";
import { companyPath } from "@/lib/jobs/presentation";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Empty, EmptyHeader, EmptyTitle, EmptyDescription } from "@/components/ui/empty";
export default async function AdminIssuesPage({ searchParams }: { searchParams: Promise<{ type?: string }> }) {
  await requireAdmin();
  const { type } = await searchParams;
  const all = await getIssues();
  const selected = issueReasons.find(reason => reason === type);
  const issues = selected ? all.filter(issue => issue.reasons.includes(selected)) : all;
  return <><header className="admin-page-heading"><div><p className="eyebrow">Visitor feedback</p><h1>Issues raised</h1><p>Latest {all.length} reports, up to 100. Filter by the reason visitors selected.</p></div></header>
    <nav className="admin-filter-tabs" aria-label="Issue type">{["All", ...issueReasons].map(reason => <Link key={reason} aria-current={selected === reason || (!selected && reason === "All") ? "page" : undefined} href={reason === "All" ? "/admin/issues" : `/admin/issues?type=${encodeURIComponent(reason)}`}>{reason}<span>{reason === "All" ? all.length : all.filter(issue => issue.reasons.includes(reason)).length}</span></Link>)}</nav>
    <div className="admin-feedback-list">{issues.map(issue => <Card key={issue.id}><CardHeader><div className="admin-report-heading"><CardTitle>{issue.jobTitle || issue.companyName || "General issue"}</CardTitle><time dateTime={issue.createdAt}>{new Date(issue.createdAt).toLocaleString("en", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" })} UTC</time></div><CardDescription>{issue.reasons.join(" · ") || "Remark"}{issue.companyName && issue.jobTitle ? ` · ${issue.companyName}` : ""}</CardDescription></CardHeader><CardContent>{issue.description ? <p className="admin-report-description">{issue.description}</p> : null}<div className="admin-report-links">{issue.jobId ? <Link href={`/jobs/${encodeURIComponent(issue.jobId)}`}>View job</Link> : null}{issue.companySlug ? <Link href={companyPath(issue.companySlug)}>View company</Link> : null}</div></CardContent></Card>)}{!issues.length ? <Empty><EmptyHeader><EmptyTitle>No reports here</EmptyTitle><EmptyDescription>Visitor reports will appear in this queue.</EmptyDescription></EmptyHeader></Empty> : null}</div></>;
}
