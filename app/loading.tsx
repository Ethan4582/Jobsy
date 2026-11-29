import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-16 sm:px-6">
      <Skeleton className="h-10 w-56" />
      <div className="mt-10 flex flex-col gap-4">
        {Array.from({ length: 6 }).map((_, index) => <Skeleton key={index} className="h-24 w-full" />)}
      </div>
    </main>
  );
}
