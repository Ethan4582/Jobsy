import { DownloadIcon, LightbulbIcon, Trash2Icon } from "lucide-react";
import { requireAdmin } from "@/lib/admin-auth";
import { getFeatureQueue } from "@/lib/admin/feedback";
import { featureStatuses, type FeatureStatus } from "@/lib/admin/store";
import { removeFeedback, updateFeature } from "@/app/admin/actions";
import { Button } from "@/components/ui/button";
import { dateTime, EmptyState, PageHeader, Segmented, StatusPill, timeAgo } from "@/components/admin/ui";

export const metadata = { title: "Feature requests" };

const labels: Record<FeatureStatus, string> = { new: "New", planned: "Planned", in_progress: "In progress", shipped: "Shipped", declined: "Declined" };

export default async function AdminFeaturesPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requireAdmin();
  const { status: raw } = await searchParams;
  const status = featureStatuses.find((value) => value === raw) || (raw === "all" ? "all" : "new");
  const all = await getFeatureQueue();
  const rows = all.filter((row) => status === "all" || row.status === status);

  return (
    <>
      <PageHeader
        eyebrow="Inbox"
        title="Feature requests"
        description="Ideas visitors sent through “Request a feature”. Move each one through planned, in progress, and shipped."
        actions={<Button variant="outline" render={<a href="/admin/export/feature-requests" download />}><DownloadIcon aria-hidden="true" />Export CSV</Button>}
      />
      <div className="adm-toolbar">
        <Segmented label="Request status" items={[...featureStatuses, "all" as const].map((value) => ({
          label: value === "all" ? "All" : labels[value],
          href: value === "new" ? "/admin/features" : `/admin/features?status=${value}`,
          active: status === value,
          count: value === "all" ? all.length : all.filter((row) => row.status === value).length,
        }))} />
      </div>
      <div className="adm-feed">
        {rows.map((row) => (
          <article key={row.id} className="adm-card" data-muted={row.status === "declined" || row.status === "shipped"}>
            <div className="adm-card-head">
              <div>
                <h2 className="adm-card-title">{row.title}</h2>
                <p className="adm-card-meta"><time dateTime={row.createdAt} title={dateTime(row.createdAt)}>Received {timeAgo(row.createdAt)}</time>{row.updatedAt ? <span>Updated {timeAgo(row.updatedAt)}</span> : null}</p>
              </div>
              <StatusPill status={row.status} label={labels[row.status]} />
            </div>
            <p className="adm-card-body">{row.description}</p>
            <div className="adm-card-actions">
              <form action={updateFeature}>
                <input type="hidden" name="id" value={row.id} />
                {featureStatuses.filter((value) => value !== row.status).map((value) => (
                  <button key={value} className="adm-btn" data-variant={value === "planned" && row.status === "new" ? "primary" : undefined} type="submit" name="status" value={value}>{labels[value]}</button>
                ))}
              </form>
              <span className="adm-spacer" />
              <form action={removeFeedback}>
                <input type="hidden" name="kind" value="feature" />
                <input type="hidden" name="id" value={row.id} />
                <button className="adm-btn" data-variant="danger" type="submit" aria-label="Delete request permanently"><Trash2Icon aria-hidden="true" />Delete</button>
              </form>
            </div>
          </article>
        ))}
        {!rows.length ? <div className="adm-card"><EmptyState icon={LightbulbIcon} title="Nothing here" description="Requests from the “Request a feature” form appear here." /></div> : null}
      </div>
    </>
  );
}
