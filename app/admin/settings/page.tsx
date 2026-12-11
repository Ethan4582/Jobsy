import { requireAdmin } from "@/lib/admin-auth";
import { PageHeader, Panel, StatusPill } from "@/components/admin/ui";

export const metadata = { title: "Deployment" };

const groups = [
  { title: "Admin security", description: "Production requires Cloudflare Access and a signed password session.", names: ["ADMIN_PASSWORD", "ADMIN_SESSION_SECRET", "ADMIN_ACCESS_TEAM_DOMAIN", "ADMIN_ACCESS_AUD"] },
  { title: "Public feedback", description: "Turnstile verifies reports, requests, and company suggestions before storage.", names: ["NEXT_PUBLIC_TURNSTILE_SITE_KEY", "TURNSTILE_SECRET_KEY", "NEXT_PUBLIC_SITE_URL"] },
  { title: "Optional services", description: "Traffic analytics and public logo hosting.", names: ["NEXT_PUBLIC_CLOUDFLARE_WEB_ANALYTICS_TOKEN", "NEXT_PUBLIC_R2_PUBLIC_BASE_URL"] },
];

export default async function AdminSettingsPage() {
  await requireAdmin();
  return (
    <>
      <PageHeader eyebrow="System" title="Deployment readiness" description="Configuration status only. Secret values never appear here." />
      <div className="adm-grid adm-grid-halves" style={{ marginTop: 0 }}>
        <Panel title="Deployment guide">
          <p className="adm-prose">The full setup lives in <code>docs/deployment.md</code>.</p>
          <ol className="adm-steps" style={{ marginTop: 16 }}>
            <li>Create D1, R2, Turnstile, and the Cloudflare Access application.</li>
            <li>Fill the environment variables and replace the Wrangler resource placeholders.</li>
            <li>Apply every D1 migration, including <code>0007_admin_workflows.sql</code> for inbox triage and <code>0008_scan_runs.sql</code> for the footer&rsquo;s latest-scan figures, and <code>0009_issue_context.sql</code> for reported links on issues.</li>
            <li>Scan your private sources into D1. Admin edits are re-applied after each sync.</li>
            <li>Build and deploy the Worker, then verify admin access, feedback forms, job links, and the sitemap.</li>
          </ol>
        </Panel>
        {groups.map((group) => (
          <Panel key={group.title} title={group.title}>
            <p className="adm-prose" style={{ marginBottom: 14 }}>{group.description}</p>
            <dl className="adm-config">
              {group.names.map((name) => (
                <div key={name}><dt><code>{name}</code></dt><dd>{process.env[name] ? <StatusPill status="ok" label="Configured" tone="good" /> : <StatusPill status="missing" label="Not set" tone="neutral" />}</dd></div>
              ))}
            </dl>
          </Panel>
        ))}
      </div>
      <p className="adm-prose" style={{ marginTop: 16 }}>D1 migrations, Access policies, bindings, WAF rules, and domain configuration must also be verified in Cloudflare. Configuration presence alone does not confirm connectivity.</p>
    </>
  );
}
