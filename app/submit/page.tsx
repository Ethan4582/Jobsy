import type { Metadata } from "next";
import { PageShell } from "@/components/page-shell";
import { SubmitForm } from "./submit-form";

export const metadata: Metadata = {
  title: "Help us grow",
  description:
    "Know a company we're missing? Suggest one and we'll add it — free, no account required.",
};

export default function SubmitPage() {
  return (
    <PageShell>
      <main id="main-content" className="page-width page-main submit-page">
        <p className="eyebrow">Help us grow</p>
        <h1>Know a company we&rsquo;re missing?</h1>
        <p className="submit-lead">
          Suggest a company and we&rsquo;ll add it on the next scan. We only track
          official career pages on <strong>Ashby, Greenhouse, Lever, Keka,</strong> and{" "}
          <strong>Gem</strong> — send us a link from one of those and the company name.
        </p>
        <SubmitForm />
      </main>
    </PageShell>
  );
}
