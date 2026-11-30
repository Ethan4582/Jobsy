import type { Metadata } from "next";
import Link from "next/link";
import { CompanyMark } from "@/components/company-mark";
import { PageShell } from "@/components/page-shell";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { getCompanies } from "@/lib/jobs/repository";
import { companyPath } from "@/lib/jobs/presentation";
export const metadata: Metadata = { title: "Companies" };
export const dynamic = "force-dynamic";
export default async function CompaniesPage({ searchParams }: { searchParams: Promise<{ q?: string; provider?: string; hiring?: string }> }) {
 const params = await searchParams;
 const all = await getCompanies();
 const companies = all.filter(c => (!params.q || c.name.toLowerCase().includes(params.q.toLowerCase())) && (!params.provider || c.provider === params.provider) && (!params.hiring || c.openRoleCount > 0));
 return <PageShell><main className="mx-auto max-w-6xl px-4 pt-12 sm:px-6">
 <h1 className="font-display text-3xl font-bold">Companies</h1><p className="mt-2 text-muted-foreground">Explore companies and their open software roles.</p>
 <div className="mt-8 grid gap-8 md:grid-cols-[14rem_minmax(0,1fr)]">
 <form className="flex h-fit flex-col gap-5 rounded-xl border bg-card p-5">
 <label className="flex flex-col gap-2 text-sm">Search companies<Input name="q" defaultValue={params.q} placeholder="Company name" /></label>
 <label className="flex flex-col gap-2 text-sm">Job platform<NativeSelect name="provider" defaultValue={params.provider || ""}><NativeSelectOption value="">All platforms</NativeSelectOption>{[...new Set(all.map(c=>c.provider))].sort().map(p=><NativeSelectOption key={p} value={p}>{p}</NativeSelectOption>)}</NativeSelect></label>
 <label className="flex flex-col gap-2 text-sm">Openings<NativeSelect name="hiring" defaultValue={params.hiring || ""}><NativeSelectOption value="">All companies</NativeSelectOption><NativeSelectOption value="yes">Has open roles</NativeSelectOption></NativeSelect></label>
 <Button type="submit">Filter companies</Button><Link href="/companies" className="text-center text-sm text-muted-foreground">Clear filters</Link>
 </form>
 <section aria-label="Company directory"><p className="mb-4 text-sm text-muted-foreground">{companies.length} of {all.length} companies</p><div className="overflow-hidden rounded-xl border bg-card">{companies.map(c=><Link key={c.slug} href={companyPath(c.slug)} className="flex items-start gap-4 border-b p-6 last:border-0 hover:bg-muted/50"><CompanyMark name={c.name} logoUrl={c.profile?.logoUrl} size="lg" /><div className="min-w-0"><h2 className="font-display text-lg font-bold">{c.name}</h2>{c.profile?.tagline ? <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{c.profile.tagline}</p> : null}<p className="mt-3 text-sm text-primary">{c.openRoleCount} open {c.openRoleCount === 1 ? "role" : "roles"} →</p></div></Link>)}{!companies.length ? <p className="p-8 text-muted-foreground">No matching companies. Try clearing the filters.</p> : null}</div></section>
 </div></main></PageShell>;
}
