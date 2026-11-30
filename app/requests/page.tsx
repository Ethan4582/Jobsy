import { notFound } from "next/navigation";
import { getCompanies } from "@/lib/jobs/repository";
import { PageShell } from "@/components/page-shell";
export const dynamic = "force-dynamic";
export default async function RequestsPage() {
  if (process.env.NODE_ENV !== "development") notFound();
  const pending = (await getCompanies()).filter(c=>!c.profile?.tagline || !c.profile?.description);
  return <PageShell><main className="mx-auto max-w-4xl px-6 pt-12"><h1 className="text-3xl font-bold">AI requests</h1><p className="mt-4 text-muted-foreground">Local review queue. Approve selected company slugs in your terminal, then give the generated batch to your chat agent.</p><pre className="my-6 overflow-auto rounded-lg bg-muted p-4 text-sm">bun scripts/ai-queue.ts approve slug-one,slug-two</pre><div className="divide-y">{pending.map(c=><article key={c.slug} className="py-5"><h2 className="font-semibold">{c.name}</h2><p className="text-sm text-muted-foreground">{c.slug} · Company introduction · {c.profile?.sourceDescription ? "Source context available" : "Source context needed"}</p></article>)}</div>{!pending.length ? <p>All company introductions are complete.</p> : null}</main></PageShell>;
}
