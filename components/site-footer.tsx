import Link from "next/link";
import { Separator } from "@/components/ui/separator";

export function SiteFooter() {
  return (
    <footer className="mx-auto mt-20 w-full max-w-6xl px-4 pb-8 sm:px-6">
      <Separator />
      <div className="flex flex-col gap-2 py-5 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <p>Jobsy · official career links, refreshed by your scanner.</p>
        <div className="flex gap-4">
          <Link href="/jobs" className="whitespace-nowrap hover:text-foreground">Jobs</Link>
          <Link href="/companies" className="whitespace-nowrap hover:text-foreground">Companies</Link>
        </div>
      </div>
    </footer>
  );
}
