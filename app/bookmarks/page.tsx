import type { Metadata } from "next";
import { PageShell } from "@/components/page-shell";
import { BookmarkedJobs } from "@/components/bookmarked-jobs";
export const metadata: Metadata = { title: "Bookmarks", robots: { index: false, follow: true } };
export default function BookmarksPage() {
  return <PageShell><main id="main-content" className="page-width page-main"><header className="page-heading"><h1>Bookmarks</h1><p>Saved in this browser. Open a role to check its current availability.</p></header><BookmarkedJobs /></main></PageShell>;
}
