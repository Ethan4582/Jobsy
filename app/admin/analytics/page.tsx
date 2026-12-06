import { BarChart3Icon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";

const metrics = ["Unique visitors", "Job detail opens", "Company profile views"];

export default function AdminAnalyticsPage() {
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
      <div className="analytics-metrics">
        {metrics.map((metric) => <Card key={metric}><CardHeader><CardDescription>{metric}</CardDescription><CardTitle>—</CardTitle></CardHeader><CardContent><p className="text-sm text-muted-foreground">Awaiting data source</p></CardContent></Card>)}
      </div>
      <Empty className="analytics-empty"><EmptyHeader><EmptyMedia variant="icon"><BarChart3Icon aria-hidden="true" /></EmptyMedia><EmptyTitle>Traffic history will appear here</EmptyTitle><EmptyDescription>After Cloudflare analytics is connected, this panel can show visits over time without adding event-heavy product tracking.</EmptyDescription></EmptyHeader></Empty>
    </>
  );
}
