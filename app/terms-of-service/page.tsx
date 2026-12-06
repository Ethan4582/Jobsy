import type { Metadata } from "next";
import Link from "next/link";
import { PageShell } from "@/components/page-shell";

export const metadata: Metadata = {
  title: "Terms of Service",
  alternates: { canonical: "/terms-of-service" },
  description:
    "The terms that govern your use of Jobsy — a free, independent job board that links you directly to official company career pages.",
};

const LAST_UPDATED = "December 6, 2026";
const TWITTER_URL =
  process.env.NEXT_PUBLIC_CREATOR_TWITTER_URL || "https://x.com/ashirwadsingh_";

export default function TermsPage() {
  return (
    <PageShell>
      <main id="main-content" className="page-width page-main legal-page">
        <p className="eyebrow">Legal</p>
        <h1>Terms of Service</h1>
        <p className="legal-meta">Last updated: {LAST_UPDATED}</p>

        <p className="legal-lead">
          These Terms of Service (&ldquo;Terms&rdquo;) govern your use of Jobsy
          (the &ldquo;Service&rdquo;). By using Jobsy you agree to these Terms.
          If you do not agree, please do not use the Service.
        </p>

        <h2>1. What Jobsy is</h2>
        <p>
          Jobsy is an independent job board. We gather publicly available job
          openings from official company career pages and present them in one
          searchable place. When you choose to apply, we send you directly to
          the company&rsquo;s own official application page. We are not a
          recruiter, staffing agency, or employer, and we do not process
          applications on your behalf.
        </p>

        <h2>2. Always free</h2>
        <p>
          Jobsy is free to use. We do not charge you, we do not put jobs behind
          a paywall, and we will never ask you for payment to view or apply to a
          listing. The Service may display sponsorship on the page to help cover
          running costs, but this never restricts your access to any job or link.
        </p>

        <h2>3. No account required</h2>
        <p>
          You do not need to create an account or share personal information to
          browse jobs or follow an application link. We do not collect resumes,
          contact details, or login credentials. We use privacy-respecting,
          aggregate analytics only (for example, page views and anonymous
          outbound-click counts) to understand what is useful and keep the
          Service healthy.
        </p>

        <h2>4. Independence &amp; no affiliation</h2>
        <p>
          Jobsy is an independent platform dedicated to providing information
          about job openings. We are not affiliated with, nor do we represent,
          any company, agency, or agent mentioned in the job listings. Company
          names, logos, and trademarks belong to their respective owners and are
          used only to identify the source of a listing.
        </p>

        <h2>5. Accuracy of listings</h2>
        <p>
          Listings are sourced from third-party career pages and may change,
          close, or contain errors after we gather them. We refresh data
          regularly, but we cannot guarantee that any listing is current,
          complete, or accurate. Always confirm the details, requirements, and
          status of a role on the company&rsquo;s official page before applying.
          If you believe a listing is expired or incorrect, you can flag it from
          the job page so we can review it.
        </p>

        <h2>6. Applying to jobs</h2>
        <p>
          All applications happen on the company&rsquo;s own website. Any
          information you provide during an application is governed by that
          company&rsquo;s terms and privacy policy, not ours. Jobsy is not
          responsible for employers&rsquo; hiring decisions, communications, or
          processes.
        </p>

        <h2>7. Acceptable use</h2>
        <p>
          You agree not to misuse the Service, including by scraping or bulk
          extracting data, attempting to disrupt or overload the Service,
          circumventing rate limits or security controls, or using the Service
          for any unlawful purpose. We may limit or block access that threatens
          the Service or its users.
        </p>

        <h2>8. Submitting a company</h2>
        <p>
          If you suggest a company for us to track, you confirm the information
          is accurate to the best of your knowledge and that you have the right
          to share it. Suggestions are reviewed manually and may or may not be
          added, at our discretion.
        </p>

        <h2>9. Third-party links</h2>
        <p>
          The Service links to external websites we do not control, including
          company career pages. We are not responsible for the content,
          policies, or practices of any third-party site. Following an external
          link is at your own discretion.
        </p>

        <h2>10. Intellectual property</h2>
        <p>
          The Jobsy name, design, and original content are ours. Job descriptions
          and company materials remain the property of their respective owners.
          Nothing here grants you rights to third-party content beyond ordinary
          personal use of the Service.
        </p>

        <h2>11. Disclaimer &amp; limitation of liability</h2>
        <p>
          The Service is provided &ldquo;as is&rdquo; and &ldquo;as
          available,&rdquo; without warranties of any kind. To the fullest extent
          permitted by law, Jobsy and its maintainer are not liable for any
          indirect, incidental, or consequential damages arising from your use
          of the Service or reliance on any listing.
        </p>

        <h2>12. Changes to these Terms</h2>
        <p>
          We may update these Terms from time to time. The &ldquo;Last
          updated&rdquo; date above reflects the latest version. Continued use of
          the Service after changes means you accept the updated Terms.
        </p>

        <h2>13. Contact</h2>
        <p>
          Questions about these Terms? Reach the maintainer on{" "}
          <a href={TWITTER_URL} target="_blank" rel="noreferrer" className="text-link">
            Twitter / X
          </a>
          .
        </p>

        <Link href="/jobs" className="text-link legal-back">
          Browse jobs
        </Link>
      </main>
    </PageShell>
  );
}
