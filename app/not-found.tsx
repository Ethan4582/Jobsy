import Link from "next/link";
import { PageShell } from "@/components/page-shell";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return <PageShell><main id="main-content" className="page-width not-found-page">
    <div className="not-found-number" aria-hidden="true"><span>4</span><span className="not-found-zero">0</span><span>4</span></div>
    <p className="eyebrow">404 · Page not found</p>
    <h1>A fresh start is one click away.</h1>
    <p>This link may have moved, or the page may no longer exist. There are more opportunities to explore.</p>
    <Button className="apply-button" size="lg" render={<Link href="/jobs" />}>Browse open jobs</Button>
  </main></PageShell>;
}
