import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";

export function PaginationNav({ page, pageCount, searchParams, basePath = "/jobs" }: { basePath?: string; page: number; pageCount: number; searchParams: Record<string, string | string[] | undefined> }) {
  if (pageCount <= 1) return null;

  function href(nextPage: number): string {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(searchParams)) {
      for (const item of Array.isArray(value) ? value : value ? [value] : []) params.append(key, item);
    }
    params.set("page", String(nextPage));
    return `${basePath}?${params.toString()}`;
  }

  return (
    <Pagination className="mt-8">
      <PaginationContent className="w-full justify-between">
        <PaginationItem>
          {page > 1 ? <PaginationPrevious href={href(page - 1)} /> : null}
        </PaginationItem>
        <PaginationItem>
          <span className="text-sm tabular-nums text-muted-foreground">Page {page} of {pageCount}</span>
        </PaginationItem>
        <PaginationItem>
          {page < pageCount ? <PaginationNext href={href(page + 1)} /> : null}
        </PaginationItem>
      </PaginationContent>
    </Pagination>
  );
}
