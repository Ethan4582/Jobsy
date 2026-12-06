import Link from "next/link";
import {
  BriefcaseBusinessIcon,
  NetworkIcon,
} from "lucide-react";
import { GitHubMark, XMark } from "@/components/brand-icons";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";

export function SiteFooter() {
  const creatorLinks = [
    {
      label: "GitHub",
      href: process.env.NEXT_PUBLIC_CREATOR_GITHUB_URL || "https://github.com/Ethan4582/Jobsy",
      icon: GitHubMark,
    },
    {
      label: "LinkedIn",
      href: process.env.NEXT_PUBLIC_CREATOR_LINKEDIN_URL,
      icon: NetworkIcon,
    },
    {
      label: "X / Twitter",
      href: process.env.NEXT_PUBLIC_CREATOR_TWITTER_URL || "https://x.com/ashirwadsingh_",
      icon: XMark,
    },
  ];
  return (
    <footer className="site-footer">
      <div className="footer-grid page-width">
        <div>
          <Link href="/" className="brand">
            <span className="brand-symbol">
              <BriefcaseBusinessIcon aria-hidden="true" />
            </span>
            Jobsy<span className="brand-dot">.</span>
          </Link>
          <p>
            Official career links,
            <br />
            refreshed by your scanner.
          </p>
        </div>
        <nav aria-label="Footer">
          <h2>Explore</h2>
          <Button variant="link" render={<Link href="/jobs" />}>Jobs</Button>
          <Button variant="link" render={<Link href="/companies" />}>Companies</Button>
        </nav>
        <div className="footer-creator">
          <h2>Built by Ashirwad</h2>
          {creatorLinks.map(({ label, href, icon: Icon }) =>
            href ? (
              <Button key={label} variant="ghost" render={<a href={href} target="_blank" rel="noreferrer" />}>
                <Icon />
                {label}
              </Button>
            ) : (
              <Button
                key={label}
                variant="ghost"
                disabled
                title="Link hasn’t been added yet"
              >
                <Icon />
                {label}
              </Button>
            ),
          )}
        </div>
      </div>
      <Separator />
      <div className="footer-bottom page-width">
        <span>Jobsy</span>
        <span>Fresh software roles, without the noise.</span>
      </div>
    </footer>
  );
}
