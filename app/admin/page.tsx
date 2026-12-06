import Link from "next/link";
import { requireAdmin } from "@/lib/admin-auth";
import { getCompanies } from "@/lib/jobs/repository";
import { getIssues } from "@/lib/issues";
import { getFeatureRequests } from "@/lib/feature-requests";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
export default async function AdminPage() {
  await requireAdmin();
  const [companies, issues, features] = await Promise.all([getCompanies(), getIssues(), getFeatureRequests()]);
  const metrics = [{ label: "Companies", value: companies.length, href: "/admin/companies" }, { label: "Open roles", value: companies.reduce((sum, c) => sum + c.openRoleCount, 0), href: "/jobs" }, { label: "Recent issues", value: issues.length, href: "/admin/issues" }, { label: "Recent requests", value: features.length, href: "/admin/features" }];
  return <><header className="admin-page-heading"><div><p className="eyebrow">Your workspace</p><h1>Overview</h1><p>Review company data, visitor feedback, and deployment readiness.</p></div></header>
    <div className="admin-stat-grid">{metrics.map(metric => <Card key={metric.label}><CardHeader><CardDescription>{metric.label}</CardDescription><CardTitle><Link href={metric.href}>{metric.value}</Link></CardTitle></CardHeader></Card>)}</div>
    <div className="admin-overview-grid"><Card><CardHeader><CardTitle>Keep the board accurate</CardTitle><CardDescription>Review visitor reports and scan warnings in separate queues.</CardDescription></CardHeader><CardContent className="admin-quick-links"><Link href="/admin/issues">Review issues raised <span>{issues.length} recent</span></Link><Link href="/admin/logs">Review scan warnings <span>{companies.filter(c => c.scanStatus === "failed").length} failed scans</span></Link><Link href="/admin/features">Read feature requests <span>{features.length} recent</span></Link></CardContent></Card><Card><CardHeader><CardTitle>Ready for launch</CardTitle><CardDescription>Check your required services and security configuration.</CardDescription></CardHeader><CardContent><p className="admin-muted">Feedback queues show the latest 100 submissions each. Analytics remains separate from visitor feedback.</p><Link className="admin-text-link" href="/admin/settings">Deployment checklist</Link></CardContent></Card></div></>;
}
