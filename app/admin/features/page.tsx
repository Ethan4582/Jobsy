import { requireAdmin } from "@/lib/admin-auth";
import { getFeatureRequests } from "@/lib/feature-requests";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty, EmptyHeader, EmptyTitle, EmptyDescription } from "@/components/ui/empty";
export default async function AdminFeaturesPage() {
  await requireAdmin();
  const requests = await getFeatureRequests();
  return <><header className="admin-page-heading"><div><p className="eyebrow">Product ideas</p><h1>Feature requests</h1><p>Latest {requests.length} ideas from visitors, up to 100.</p></div></header><div className="admin-feedback-list">{requests.map(request => <Card key={request.id}><CardHeader><div className="admin-report-heading"><CardTitle>{request.title}</CardTitle><time dateTime={request.createdAt}>{new Date(request.createdAt).toLocaleString("en", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" })} UTC</time></div></CardHeader><CardContent><p className="admin-report-description">{request.description}</p></CardContent></Card>)}{!requests.length ? <Empty><EmptyHeader><EmptyTitle>No requests yet</EmptyTitle><EmptyDescription>Ideas submitted through Request a feature will appear here.</EmptyDescription></EmptyHeader></Empty> : null}</div></>;
}
