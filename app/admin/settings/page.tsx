import { requireAdmin } from "@/lib/admin-auth";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
export default async function AdminSettingsPage() {
  await requireAdmin();
  const groups = [
    { title: "Admin security", description: "Production requires Cloudflare Access and a signed password session.", names: ["ADMIN_PASSWORD", "ADMIN_SESSION_SECRET", "ADMIN_ACCESS_TEAM_DOMAIN", "ADMIN_ACCESS_AUD"] },
    { title: "Public feedback", description: "Turnstile verifies reports and requests before storage.", names: ["NEXT_PUBLIC_TURNSTILE_SITE_KEY", "TURNSTILE_SECRET_KEY", "NEXT_PUBLIC_SITE_URL"] },
    { title: "Optional services", description: "Traffic analytics and public logo hosting.", names: ["NEXT_PUBLIC_CLOUDFLARE_WEB_ANALYTICS_TOKEN", "NEXT_PUBLIC_R2_PUBLIC_BASE_URL"] },
  ];
  return <><header className="admin-page-heading"><div><p className="eyebrow">Configuration</p><h1>Deployment readiness</h1><p>Only configuration status is shown. Secret values never appear here.</p></div></header><div className="admin-feedback-list">{groups.map(group => <Card key={group.title}><CardHeader><CardTitle>{group.title}</CardTitle><CardDescription>{group.description}</CardDescription></CardHeader><CardContent><dl className="admin-config-list">{group.names.map(name => <div key={name}><dt><code>{name}</code></dt><dd>{process.env[name] ? "Configured" : "Not configured"}</dd></div>)}</dl></CardContent></Card>)}</div><p className="admin-muted">D1 migrations, Access policies, bindings, WAF rules, and domain configuration must also be verified in Cloudflare before launch. Configuration presence alone does not confirm connectivity.</p></>;
}
