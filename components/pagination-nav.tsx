import Link from "next/link";
import { ArrowLeftIcon, ArrowRightIcon } from "lucide-react";
import { Button } from "@/components/ui/button";

export function PaginationNav({ page, pageCount, searchParams }: { page: number; pageCount: number; searchParams: Record<string, string | undefined> }) {
  if (pageCount <= 1) return null;

  function href(nextPage: number): string {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(searchParams)) if (value) params.set(key, value);
    params.set("page", String(nextPage));
    return `/jobs?${params.toString()}`;
  }

  return (
    <nav aria-label="Job pages" className="mt-8 flex items-center justify-between gap-4">
      {page > 1 ? <Button variant="outline" render={<Link href={href(page - 1)} />}><ArrowLeftIcon data-icon="inline-start" />Previous</Button> : <span />}
      <p className="text-sm tabular-nums text-muted-foreground">Page {page} of {pageCount}</p>
      {page < pageCount ? <Button variant="outline" render={<Link href={href(page + 1)} />}>Next<ArrowRightIcon data-icon="inline-end" /></Button> : <span />}
    </nav>
  );
}
