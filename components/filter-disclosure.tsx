"use client";

import { useState, type ReactNode } from "react";
import { SlidersHorizontalIcon } from "lucide-react";
import { Button } from "@/components/ui/button";

export function FilterDisclosure({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return <div className="jobs-filter-container" data-open={open}>
    <Button className="jobs-filter-toggle" variant="outline" aria-expanded={open} aria-controls="job-filter-options" onClick={() => setOpen(!open)}>
      <SlidersHorizontalIcon data-icon="inline-start" />{open ? "Hide filters" : "Show filters"}
    </Button>
    <div id="job-filter-options" className="job-filter-options">{children}</div>
  </div>;
}
