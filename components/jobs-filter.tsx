"use client";

import { FormEvent, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { SearchIcon, XIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const categories = ["Backend", "Frontend", "Full stack", "Mobile", "AI / ML", "Data", "Platform / Infra", "DevOps / SRE", "QA / SDET", "Security", "Engineering Management", "Solutions", "Software Engineering"];
const dates = [
  { value: "1", label: "Last 24 hours" },
  { value: "3", label: "Last 3 days" },
  { value: "7", label: "Last 7 days" },
  { value: "14", label: "Last 14 days" },
  { value: "30", label: "Last 30 days" },
];

interface JobsFilterProps {
  values: { q?: string; category?: string; locationType?: string; country?: string; employmentType?: string; date?: string; company?: string };
  companyName?: string;
}

export function JobsFilter({ values, companyName }: JobsFilterProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  function update(name: string, value: string): void {
    const params = new URLSearchParams(searchParams.toString());
    if (value && value !== "all") params.set(name, value);
    else params.delete(name);
    params.delete("page");
    startTransition(() => router.replace(`${pathname}?${params.toString()}`, { scroll: false }));
  }

  function submit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    update("q", String(data.get("q") || "").trim());
  }

  const hasFilters = Boolean(values.q || values.category || values.locationType || values.country || values.employmentType || values.date || values.company);

  return (
    <div className="flex flex-col gap-3" aria-busy={isPending}>
      <form onSubmit={submit} className="flex items-center gap-2" role="search">
        <label htmlFor="job-search" className="sr-only">Search jobs</label>
        <Input key={values.q || ""} id="job-search" name="q" type="search" defaultValue={values.q} placeholder="Search title, company, or skill" className="h-11" />
        <Button type="submit" size="lg" className="h-11" disabled={isPending}><SearchIcon data-icon="inline-start" />{isPending ? "Searching…" : "Search"}</Button>
      </form>
      <div className="grid grid-cols-2 gap-2 lg:grid-cols-5" aria-label="Filter options">
        <Select value={values.category || "all"} onValueChange={(value) => update("category", value || "all")}>
          <SelectTrigger className="h-11 w-full"><SelectValue>{values.category || "All roles"}</SelectValue></SelectTrigger>
          <SelectContent><SelectGroup><SelectItem value="all">All roles</SelectItem>{categories.map((category) => <SelectItem key={category} value={category}>{category}</SelectItem>)}</SelectGroup></SelectContent>
        </Select>
        <Select value={values.locationType || "all"} onValueChange={(value) => update("locationType", value || "all")}>
          <SelectTrigger className="h-11 w-full"><SelectValue>{values.locationType || "Any work style"}</SelectValue></SelectTrigger>
          <SelectContent><SelectGroup><SelectItem value="all">Any work style</SelectItem><SelectItem value="Remote">Remote</SelectItem><SelectItem value="Hybrid">Hybrid</SelectItem><SelectItem value="On-site">On-site</SelectItem></SelectGroup></SelectContent>
        </Select>
        <Select value={values.country || "all"} onValueChange={(value) => update("country", value || "all")}>
          <SelectTrigger className="h-11 w-full"><SelectValue>{values.country || "Any country"}</SelectValue></SelectTrigger>
          <SelectContent><SelectGroup><SelectItem value="all">Any country</SelectItem><SelectItem value="India">India</SelectItem><SelectItem value="United States">United States</SelectItem><SelectItem value="United Kingdom">United Kingdom</SelectItem><SelectItem value="Canada">Canada</SelectItem><SelectItem value="Unspecified">Unspecified</SelectItem></SelectGroup></SelectContent>
        </Select>
        <Select value={values.employmentType || "all"} onValueChange={(value) => update("employmentType", value || "all")}>
          <SelectTrigger className="h-11 w-full"><SelectValue>{values.employmentType || "Any job type"}</SelectValue></SelectTrigger>
          <SelectContent><SelectGroup><SelectItem value="all">Any job type</SelectItem><SelectItem value="Full-time">Full-time</SelectItem><SelectItem value="Part-time">Part-time</SelectItem><SelectItem value="Contract">Contract</SelectItem><SelectItem value="Internship">Internship</SelectItem></SelectGroup></SelectContent>
        </Select>
        <Select value={values.date || "all"} onValueChange={(value) => update("date", value || "all")}>
          <SelectTrigger className="h-11 w-full"><SelectValue>{dates.find((date) => date.value === values.date)?.label || "Any date"}</SelectValue></SelectTrigger>
          <SelectContent><SelectGroup><SelectItem value="all">Any date</SelectItem>{dates.map((date) => <SelectItem key={date.value} value={date.value}>{date.label}</SelectItem>)}</SelectGroup></SelectContent>
        </Select>
      </div>
      {hasFilters ? <div className="flex flex-wrap items-center gap-2">
        {companyName ? <Badge variant="secondary">Company: {companyName}</Badge> : null}
        <Button variant="ghost" size="sm" onClick={() => startTransition(() => router.replace(pathname))}>
          <XIcon data-icon="inline-start" />Clear filters
        </Button>
      </div> : null}
    </div>
  );
}
