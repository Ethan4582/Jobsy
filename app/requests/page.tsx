import { notFound } from "next/navigation";
import { FileTextIcon, CheckIcon } from "lucide-react";
import { getCompanies } from "@/lib/jobs/repository";
import { PageShell } from "@/components/page-shell";
import Link from "next/link";
import { companyPath } from "@/lib/jobs/presentation";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";

export const dynamic = "force-dynamic";
export default async function RequestsPage() {
  if (process.env.NODE_ENV !== "development") notFound();
  const pending = (await getCompanies()).filter(
    (company) => !company.profile?.tagline || !company.profile?.description,
  );
  return (
    <PageShell>
      <main id="main-content" className="page-width page-main">
        <header className="page-heading">
          <p className="eyebrow">Local review queue</p>
          <h1>
            AI requests<span className="brand-dot">.</span>
          </h1>
          <p>
            Local review queue. Approve selected company slugs in your terminal,
            then give the generated batch to your chat agent.
          </p>
        </header>
        <div className="queue-layout">
          <section className="queue-list">
            <div className="results-bar">
              <h2>Company introductions</h2>
              <Badge variant="secondary">{pending.length} pending</Badge>
            </div>
            {pending.map((company) => (
              <Card key={company.slug} className="queue-row">
                <CardHeader><FileTextIcon /><CardTitle><Link href={companyPath(company.slug)}>{company.name}</Link></CardTitle><CardDescription>{company.slug} · Company introduction</CardDescription></CardHeader>
                <CardContent><Badge variant="secondary" className="queue-status">
                  {company.profile?.sourceDescription ? <CheckIcon /> : null}
                  {company.profile?.sourceDescription
                    ? "Source context available"
                    : "Source context needed"}
                </Badge></CardContent>
              </Card>
            ))}
            {!pending.length ? (
              <Empty><EmptyHeader><EmptyMedia variant="icon"><CheckIcon /></EmptyMedia><EmptyTitle>All company introductions are complete</EmptyTitle><EmptyDescription>There are no pending company profile requests.</EmptyDescription></EmptyHeader></Empty>
            ) : null}
          </section>
          <Card className="metadata-card">
            <CardHeader><CardDescription>Review the batch</CardDescription><CardTitle>Approve companies</CardTitle></CardHeader>
            <CardContent><p className="placeholder-copy">
              Approve selected company slugs in your terminal, then give the
              generated batch to your chat agent.
            </p>
            <pre className="queue-command">
              bun scripts/ai-queue.ts approve slug-one,slug-two
            </pre></CardContent>
          </Card>
        </div>
      </main>
    </PageShell>
  );
}
