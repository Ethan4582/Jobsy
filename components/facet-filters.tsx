"use client";

import Link from "next/link";
import { useEffect, useOptimistic, useRef, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { SearchIcon, SlidersHorizontalIcon, ChevronDownIcon, XIcon } from "lucide-react";
import { selectedValues, type FilterValue } from "@/lib/jobs/filters";

export interface FilterGroup {
  title: string;
  key: string;
  options: { value: string; label: string; count?: number }[];
  dropdown?: boolean;
  single?: boolean;
}
export function FacetFilters({ action, values, groups, companyName }: {
  action: string; values: Record<string, FilterValue>; groups: FilterGroup[]; companyName?: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [optimistic, setOptimistic] = useOptimistic(values);
  const search = useRef<HTMLInputElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latest = useRef(values);
  useEffect(() => { latest.current = values; if (search.current && document.activeElement !== search.current) search.current.value = String(values.q || ""); }, [values]);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  function href(next: Record<string, FilterValue>) {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(next)) for (const item of selectedValues(value)) params.append(key, item);
    return params.size ? `${action}?${params}` : action;
  }
  function update(key: string, value: string, multiple = false) {
    if (timer.current) clearTimeout(timer.current);
    const current = latest.current;
    const selected = selectedValues(current[key]);
    const next = { ...current, q: search.current?.value.trim() || undefined, [key]: multiple ? selected.includes(value) ? selected.filter(item => item !== value) : [...selected, value] : value || undefined };
    latest.current = next;
    startTransition(() => { setOptimistic(next); router.replace(href(next), { scroll: false }); });
  }
  function submit(event: FormEvent) { event.preventDefault(); update("q", search.current?.value.trim() || ""); }
  const active = Object.entries(optimistic).flatMap(([key, value]) => selectedValues(value).map(item => ({ key, value: item, label: key === "company" ? companyName || item : groups.find(group => group.key === key)?.options.find(option => option.value === item)?.label || item })));
  return <aside className="filter-sidebar" aria-label={`${action === "/companies" ? "Company" : "Job"} filters`} aria-busy={pending}>
    <div className="filter-heading"><h2><SlidersHorizontalIcon aria-hidden="true" />Filters</h2><Link href={action} onClick={() => { if (timer.current) clearTimeout(timer.current); if (search.current) search.current.value = ""; }}>Clear all</Link></div>
    <form action={action} method="get" className="facet-filter-form" onSubmit={submit}>
      <label className="facet-search"><SearchIcon aria-hidden="true" /><span className="sr-only">Search {action === "/companies" ? "companies" : "jobs"}</span><input ref={search} type="search" name="q" defaultValue={values.q as string} placeholder={action === "/companies" ? "Search companies" : "Title, company, skill"} onChange={event => { const value = event.target.value; if (timer.current) clearTimeout(timer.current); timer.current = setTimeout(() => update("q", value.trim()), 300); }} /></label>
      {active.length ? <nav className="active-filters" aria-label="Active filters">{active.map(item => <button key={`${item.key}-${item.value}`} type="button" onClick={() => { if (item.key === "q" && search.current) search.current.value = ""; if (Array.isArray(optimistic[item.key])) update(item.key, item.value, true); else update(item.key, ""); }} aria-label={`Remove filter: ${item.label}`}><span>{item.label}</span><XIcon aria-hidden="true" /></button>)}</nav> : null}
      {groups.map(group => {
        const selected = selectedValues(optimistic[group.key]);
        return <details key={group.key} className="facet-dropdown" open>
          <summary>{group.title}{selected.length ? <span>{selected.length} selected</span> : null}<ChevronDownIcon aria-hidden="true" /></summary>
          <fieldset className="facet-options"><legend className="sr-only">{group.title}</legend>
            {group.single ? <label className="facet-checkbox"><input type="radio" name={group.key} value="" checked={!selected.length} onChange={() => update(group.key, "")} /><span>Any time</span></label> : null}
            {group.options.map(option => <label className="facet-checkbox" key={option.value}><input type={group.single ? "radio" : "checkbox"} name={group.key} value={option.value} checked={selected.includes(option.value)} onChange={() => update(group.key, option.value, !group.single)} /><span>{option.label}</span>{option.count !== undefined ? <span className="facet-count">{option.count}</span> : null}</label>)}
            {!group.options.length ? <p className="facet-empty">No options for these filters.</p> : null}
          </fieldset>
        </details>;
      })}
    </form>
    <span className="sr-only" role="status">{pending ? "Updating results" : "Filters updated"}</span>
  </aside>;
}
