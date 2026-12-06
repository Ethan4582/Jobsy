import type { Metadata } from "next";
import Link from "next/link";

import { FacetFilters } from "@/components/facet-filters";
import { FilterDisclosure } from "@/components/filter-disclosure";
import { selectedValues } from "@/lib/jobs/filters";
import { LinkedInMark } from "@/components/brand-icons";
import { CompanyMark } from "@/components/company-mark";
import { PageShell } from "@/components/page-shell";
import { Button } from "@/components/ui/button";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { getCompanyDirectory, type DirectoryCompany } from "@/lib/jobs/repository";
import { companyPath } from "@/lib/jobs/presentation";

export const metadata: Metadata = { title: "Companies", alternates: { canonical: "/companies" } };
export const dynamic = "force-dynamic";

type Params = {
  q?: string;
  country?: string | string[];
  category?: string | string[];
  locationType?: string | string[];
  remote?: string;
  intern?: string;
};

export default async function CompaniesPage({
  searchParams,
}: {
  searchParams: Promise<Params>;
}) {
  const raw = await searchParams;
  const params = { ...raw, remote: undefined, q: Array.isArray(raw.q) ? raw.q[0] : raw.q, intern: Array.isArray(raw.intern) ? raw.intern[0] : raw.intern, locationType: raw.locationType || (raw.remote ? "Remote" : undefined) };
  const { companies: all, facets } = await getCompanyDirectory();
  const q = params.q?.trim().toLowerCase();

  function matches(company: DirectoryCompany, omit = "") {
    return (!q || company.name.toLowerCase().includes(q)) &&
      (omit === "country" || !selectedValues(params.country).length || selectedValues(params.country).some(value => company.countries.includes(value))) &&
      (omit === "category" || !selectedValues(params.category).length || selectedValues(params.category).some(value => company.categories.includes(value))) &&
      (omit === "locationType" || !selectedValues(params.locationType).length || selectedValues(params.locationType).some(value => company.locationTypes.includes(value))) &&
      (omit === "intern" || !params.intern || company.hasInternship);
  }
  const companies = all.filter(company => matches(company));
  function options(key: "country" | "category" | "locationType", field: "countries" | "categories" | "locationTypes") {
    const counts = new Map<string, number>();
    for (const company of all.filter(company => matches(company, key))) for (const value of company[field]) counts.set(value, (counts.get(value) || 0) + 1);
    for (const value of selectedValues(params[key])) if (!counts.has(value)) counts.set(value, 0);
    return [...counts].map(([value, count]) => ({ value, label: value, count })).sort((a, b) => b.count - a.count || a.value.localeCompare(b.value));
  }

  return (
    <PageShell>
      <main id="main-content" className="page-width page-main">
        <header className="page-heading">
          <p className="eyebrow">The company directory</p>
          <h1>
            Companies<span className="brand-dot">.</span>
          </h1>
          <p>Explore companies and their open roles — straight from the source.</p>
        </header>

        <div className="directory-layout split-directory">
          <FilterDisclosure>
            <FacetFilters action="/companies" values={params} groups={[
              { title: "Workplace", key: "locationType", options: options("locationType", "locationTypes") },
              { title: "Region", key: "country", dropdown: true, options: options("country", "countries") },
              { title: "Role", key: "category", dropdown: true, options: options("category", "categories") },
              { title: "Experience", key: "intern", options: [{ value: "1", label: "Has internships", count: all.filter(company => matches(company, "intern") && company.hasInternship).length }] },
            ]} />
          </FilterDisclosure>

          <section aria-label="Company directory" className="directory-results">
            <div className="results-bar">
              <h2>
                {companies.length} of {facets.total}{" "}
                {facets.total === 1 ? "company" : "companies"}
              </h2>
            </div>
            <div className="directory-rows" tabIndex={0} role="region" aria-label="Company results">
            {companies.length ? (
              <ul className="company-list">
                {companies.map((company) => (
                  <li key={company.slug} className="company-row">
                    <CompanyMark
                      name={company.name}
                      logoUrl={company.profile?.logoUrl}
                      size="lg"
                    />
                    <div className="company-row-body">
                      <div className="company-row-heading">
                        <h3><Link href={companyPath(company.slug)}>{company.name}</Link></h3>
                        {company.profile?.tagline ? <><span className="company-row-separator" aria-hidden="true">•</span><p>{company.profile.tagline}</p></> : null}
                      </div>
                      <div className="company-row-meta">
                        <span className="company-row-openings">{company.openRoleCount} open {company.openRoleCount === 1 ? "role" : "roles"}</span>
                        {company.countries.length ? <span className="company-row-location">{company.countries.slice(0, 3).join(" / ")}</span> : null}
                        {company.linkedinUrl ? <a className="company-row-linkedin" href={company.linkedinUrl} target="_blank" rel="noreferrer" aria-label={`${company.name} on LinkedIn`} title="LinkedIn"><LinkedInMark aria-hidden="true" /></a> : null}
                      </div>
                    </div>
                    <Button
                      className="company-row-action apply-button"
                      render={<Link href={companyPath(company.slug)} />}
                    >
                      View jobs
                    </Button>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty><EmptyHeader><EmptyTitle>No matching companies</EmptyTitle><EmptyDescription>Try clearing the filters.</EmptyDescription></EmptyHeader><EmptyContent><Button variant="outline" render={<Link href="/companies" />}>Clear filters</Button></EmptyContent></Empty>
            )}
            </div>
          </section>
        </div>
      </main>
    </PageShell>
  );
}
