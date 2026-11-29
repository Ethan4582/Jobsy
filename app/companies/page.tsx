import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRightIcon } from "lucide-react";
import { CompanyMark } from "@/components/company-mark";
import { PageShell } from "@/components/page-shell";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getCompanies } from "@/lib/jobs/repository";

export const metadata: Metadata = { title: "Companies" };
export const dynamic = "force-dynamic";

export default async function CompaniesPage() {
  const companies = await getCompanies();

  return (
    <PageShell>
      <main className="mx-auto w-full max-w-6xl px-4 pt-12 sm:px-6 sm:pt-16">
        <header className="max-w-2xl">
          <h1 className="font-display text-3xl font-bold tracking-tight">Companies</h1>
          <p className="mt-2 text-muted-foreground">Boards in the current dataset, ordered by open software roles.</p>
        </header>
        <section aria-label="Company directory" className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {companies.map((company) => (
            <Link key={company.slug} href={`/companies/${company.slug}`} className="group min-w-0">
              <Card className="h-full transition-colors group-hover:bg-muted/60">
                <CardHeader>
                  <CompanyMark name={company.name} websiteUrl={company.websiteUrl} size="lg" />
                  <CardAction><ArrowUpRightIcon className="text-muted-foreground group-hover:text-primary" /></CardAction>
                </CardHeader>
                <CardContent>
                  <CardTitle>{company.name}</CardTitle>
                  <CardDescription className="mt-1">{company.openRoleCount} open {company.openRoleCount === 1 ? "role" : "roles"}</CardDescription>
                  <p className="mt-3 text-xs uppercase tracking-wider text-muted-foreground">{company.provider}</p>
                </CardContent>
              </Card>
            </Link>
          ))}
        </section>
      </main>
    </PageShell>
  );
}
