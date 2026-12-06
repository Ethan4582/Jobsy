import type { Metadata } from "next";
import { PageShell } from "@/components/page-shell";
import { FeatureForm } from "./feature-form";
export const metadata: Metadata = { title: "Request a feature", description: "Share an idea to make finding a job on Jobsy easier.", alternates: { canonical: "/feature-request" } };
export default function FeatureRequestPage() {
  return <PageShell><main id="main-content" className="page-width page-main issue-page"><p className="eyebrow">Help shape Jobsy</p><h1>Request a feature</h1><p>Have an idea? Tell us what would make your job search easier. Please leave out personal or confidential information.</p><FeatureForm /></main></PageShell>;
}
