import { requireAdmin } from "@/lib/admin-auth";
import { BarChart3Icon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";

export const dynamic = "force-dynamic";

const metrics = ["Unique visitors", "Job detail opens", "Company profile views"];

export default async function AdminAnalyticsPage() {
  await requireAdmin();
  return (
    <>
      <header className="admin-page-heading">
        <div>
          <p className="eyebrow">Cloudflare Web Analytics</p>
          <h1>Analytics</h1>
          <p>Visitor traffic belongs here. Reports and product ideas have their own queues.</p>
        </div>
        <Badge variant="secondary">Dashboard not connected</Badge>
      </header>
      <div className="analytics-metrics">
        {metrics.map((metric) => <Card key={metric}><CardHeader><CardDescription>{metric}</CardDescription><CardTitle>—</CardTitle></CardHeader><CardContent><p className="text-sm text-muted-foreground">Awaiting data source</p></CardContent></Card>)}
      </div>
      <Empty className="analytics-empty"><EmptyHeader><EmptyMedia variant="icon"><BarChart3Icon aria-hidden="true" /></EmptyMedia><EmptyTitle>Traffic history will appear here</EmptyTitle><EmptyDescription>The public analytics beacon can record traffic after configuration. View traffic in Cloudflare Web Analytics; importing its dashboard data into this workspace is not connected yet.</EmptyDescription></EmptyHeader></Empty>
    </>
  );
}
