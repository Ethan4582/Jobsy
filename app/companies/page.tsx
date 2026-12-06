import type { Metadata } from "next";
import Link from "next/link";
import { SearchIcon, SlidersHorizontalIcon } from "lucide-react";
import { CompanyMark } from "@/components/company-mark";
import { PageShell } from "@/components/page-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import { getCompanies } from "@/lib/jobs/repository";
import { companyPath } from "@/lib/jobs/presentation";

export const metadata: Metadata = { title: "Companies" };
export const dynamic = "force-dynamic";

export default async function CompaniesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; provider?: string; hiring?: string }>;
}) {
  const params = await searchParams;
  const all = await getCompanies();
  const companies = all.filter(
    (company) =>
      (!params.q ||
        company.name.toLowerCase().includes(params.q.toLowerCase())) &&
      (!params.provider || company.provider === params.provider) &&
      (!params.hiring || company.openRoleCount > 0),
  );
  return (
    <PageShell>
      <main id="main-content" className="page-width page-main">
        <header className="page-heading">
          <p className="eyebrow">The company directory</p>
          <h1>
            Companies<span className="brand-dot">.</span>
          </h1>
          <p>Explore companies and their open software roles.</p>
        </header>
        <div className="directory-layout">
          <Card className="filter-sidebar">
            <CardHeader><CardTitle>
              <SlidersHorizontalIcon />
              Filters
            </CardTitle></CardHeader>
            <CardContent><form><FieldGroup>
            <Field>
              <FieldLabel htmlFor="company-search">Search companies</FieldLabel>
              <InputGroup><InputGroupAddon><SearchIcon /></InputGroupAddon><InputGroupInput
                id="company-search"
                name="q"
                defaultValue={params.q}
                placeholder="Company name"
              /></InputGroup>
            </Field>
            <Field>
              <FieldLabel htmlFor="company-provider">Job platform</FieldLabel>
              <NativeSelect
                id="company-provider"
                name="provider"
                defaultValue={params.provider || ""}
              >
                <NativeSelectOption value="">All platforms</NativeSelectOption>
                {[...new Set(all.map((company) => company.provider))]
                  .sort()
                  .map((provider) => (
                    <NativeSelectOption key={provider} value={provider}>
                      {provider}
                    </NativeSelectOption>
                  ))}
              </NativeSelect>
            </Field>
            <Field>
              <FieldLabel htmlFor="company-openings">Openings</FieldLabel>
              <NativeSelect id="company-openings" name="hiring" defaultValue={params.hiring || ""}>
                <NativeSelectOption value="">All companies</NativeSelectOption>
                <NativeSelectOption value="yes">
                  Has open roles
                </NativeSelectOption>
              </NativeSelect>
            </Field>
            <Button type="submit">
              Filter companies
            </Button>
            <Button variant="ghost" render={<Link href="/companies" />}>Clear filters</Button>
            </FieldGroup></form></CardContent>
          </Card>
          <section aria-label="Company directory">
            <div className="results-bar">
              <p>
                {companies.length} of {all.length} companies
              </p>
              <Badge variant="secondary">Company directory</Badge>
            </div>
            <div className="company-directory">
              {companies.map((company) => (
                <Card
                  key={company.slug}
                  className="company-directory-row"
                >
                  <CardHeader>
                    <CompanyMark name={company.name} logoUrl={company.profile?.logoUrl} size="lg" />
                    <CardTitle><Link href={companyPath(company.slug)}>{company.name}</Link></CardTitle>
                    {company.profile?.tagline ? <CardDescription>{company.profile.tagline}</CardDescription> : null}
                  </CardHeader>
                  <CardContent><Badge variant="secondary">{company.openRoleCount} open {company.openRoleCount === 1 ? "role" : "roles"}</Badge></CardContent>
                </Card>
              ))}
              {!companies.length ? (
                <Empty><EmptyHeader><EmptyTitle>No matching companies</EmptyTitle><EmptyDescription>Try clearing the filters.</EmptyDescription></EmptyHeader><EmptyContent><Button variant="outline" render={<Link href="/companies" />}>Clear filters</Button></EmptyContent></Empty>
              ) : null}
            </div>
          </section>
        </div>
      </main>
    </PageShell>
  );
}
