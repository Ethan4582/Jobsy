import { Skeleton } from "@/components/ui/skeleton";
import { PageShell } from "@/components/page-shell";

export default function Loading() {
  return (
    <PageShell>
      <main
        id="main-content"
        className="page-width page-main"
        aria-label="Loading"
        aria-busy="true"
      >
        <Skeleton className="h-10 w-56" />
        <div className="mt-10 flex flex-col gap-4">
          {Array.from({ length: 6 }).map((_, index) => (
            <Skeleton key={index} className="h-24 w-full" />
          ))}
        </div>
      </main>
    </PageShell>
  );
}
