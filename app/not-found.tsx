import Link from "next/link";
import { SearchXIcon } from "lucide-react";
import { PageShell } from "@/components/page-shell";
import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";

export default function NotFound() {
  return (
    <PageShell>
      <main id="main-content" className="page-width page-main">
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <SearchXIcon />
            </EmptyMedia>
            <EmptyTitle>
              <h1>This page is no longer here</h1>
            </EmptyTitle>
            <EmptyDescription>
              The job may have closed or the link may be incomplete.
            </EmptyDescription>
          </EmptyHeader>
          <Button variant="outline" render={<Link href="/jobs" />}>
            Browse open jobs
          </Button>
        </Empty>
      </main>
    </PageShell>
  );
}
