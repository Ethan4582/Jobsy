import { FacetFilters } from "@/components/facet-filters";
import type { JobQuery } from "@/lib/jobs/types";
import type { JobFacets } from "@/lib/jobs/repository";

export function JobsFilter({ values, companyName, facets }: {
  values: Omit<JobQuery, "page" | "limit">;
  companyName?: string;
  facets: JobFacets;
}) {
  return <FacetFilters action="/jobs" values={values} companyName={companyName} groups={[
    { title: "Workplace", key: "locationType", options: [...facets.workplaces].sort((a, b) => ["Remote", "Hybrid", "On-site"].indexOf(a.value) - ["Remote", "Hybrid", "On-site"].indexOf(b.value)).map(({ value, count }) => ({ value, label: value, count })) },
    { title: "Region", key: "country", dropdown: true, options: facets.countries.map(({ value, count }) => ({ value, label: value, count })) },
    { title: "Role", key: "category", dropdown: true, options: facets.categories.map(({ value, count }) => ({ value, label: value, count })) },
    { title: "Job type", key: "employmentType", options: facets.employmentTypes.map(({ value, count }) => ({ value, label: value, count })) },
    { title: "Date added", key: "date", dropdown: true, single: true, options: facets.dates.map(({ value, count }) => ({ value, count, label: value === "1" ? "Last 24 hours" : `Last ${value} days` })) },
  ]} />;
}
