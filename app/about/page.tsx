import Link from "next/link";
import { PageShell } from "@/components/page-shell";

export default function AboutPage() {
  return (
    <PageShell>
      <main id="main-content" className="page-width page-main about-page">
        <p className="eyebrow">About Jobsy</p>
        <h1>One calm place to review fresh software roles.</h1>
        <p>Jobsy scans supported company career pages, normalizes their open roles, and keeps the original company source one click away. The first release is intentionally focused on a small set of provider formats and a local-first scan workflow.</p>
        <Link href="/jobs" className="text-link">Browse jobs</Link>
      </main>
    </PageShell>
  );
}
