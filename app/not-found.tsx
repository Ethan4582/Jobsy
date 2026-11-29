import Link from "next/link";
import { SearchXIcon } from "lucide-react";
import { PageShell } from "@/components/page-shell";
import { Button } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";

export default function NotFound() {
  return (
    <PageShell>
      <main className="mx-auto w-full max-w-3xl px-4 py-24 sm:px-6">
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon"><SearchXIcon /></EmptyMedia>
            <EmptyTitle>This page is no longer here</EmptyTitle>
            <EmptyDescription>The job may have closed or the link may be incomplete.</EmptyDescription>
          </EmptyHeader>
          <Button variant="outline" render={<Link href="/jobs" />}>Browse open jobs</Button>
        </Empty>
      </main>
    </PageShell>
  );
}
