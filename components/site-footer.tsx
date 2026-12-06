import Link from "next/link";
import Image from "next/image";
import { GitHubMark, XMark, LinkedInMark } from "@/components/brand-icons";

const BROWSE = [
  { href: "/jobs", label: "All jobs" },
  { href: "/jobs?locationType=Remote", label: "Remote jobs" },
  { href: "/companies", label: "Companies" },
  { href: "/submit", label: "Help us grow" },
];

const RESOURCES = [
  { href: "/about", label: "About" },
  { href: "/issue", label: "Raise an issue" },
  { href: "/feature-request", label: "Request a feature" },
  { href: "/terms-of-service", label: "Terms of Service" },
  { href: "/sitemap.xml", label: "Sitemap" },
];

export function SiteFooter() {
  const github = process.env.NEXT_PUBLIC_CREATOR_GITHUB_URL || "https://github.com/Ethan4582/Jobsy";
  const linkedin = process.env.NEXT_PUBLIC_CREATOR_LINKEDIN_URL;
  const twitter = process.env.NEXT_PUBLIC_CREATOR_TWITTER_URL || "https://x.com/ashirwadsingh_";
  const connect = [
    { href: github, label: "GitHub", Icon: GitHubMark },
    linkedin ? { href: linkedin, label: "LinkedIn", Icon: LinkedInMark } : null,
    { href: twitter, label: "Twitter", Icon: XMark },
  ].filter((item): item is { href: string; label: string; Icon: typeof GitHubMark } => Boolean(item));

  return (
    <footer className="site-footer">
      <div className="footer-grid page-width">
        <div className="footer-brand">
          <Link href="/" className="brand">
            <Image src="/jobsy-logo.png" width={36} height={36} alt="" /><span>Jobsy</span>
          </Link>
          <p>Real jobs, straight from the source — free, no signup.</p>
        </div>
        <nav className="footer-col" aria-label="Browse">
          <h2>Browse</h2>
          {BROWSE.map((link) => (
            link.href === "/sitemap.xml" ? <a key={link.href} href={link.href}>{link.label}</a> : <Link key={link.href} href={link.href}>{link.label}</Link>
          ))}
        </nav>
        <nav className="footer-col" aria-label="Roles"><h2>Roles</h2>{[
          { label: "Software Developer", href: "/jobs?category=Software+Engineering" },
          { label: "AI Engineer", href: "/jobs?category=AI+%2F+ML" },
          { label: "Backend Engineer", href: "/jobs?category=Backend" },
          { label: "Frontend Engineer", href: "/jobs?category=Frontend" },
        ].map(role => <Link key={role.label} href={role.href}>{role.label}</Link>)}</nav>
        <nav className="footer-col" aria-label="Resources">
          <h2>Resources</h2>
          {RESOURCES.map((link) => (
            link.href === "/sitemap.xml" ? <a key={link.href} href={link.href}>{link.label}</a> : <Link key={link.href} href={link.href}>{link.label}</Link>
          ))}
        </nav>
        <nav className="footer-col" aria-label="Connect">
          <h2>Connect</h2>
          {connect.map(({ href, label, Icon }) => (
            <a key={label} href={href} target="_blank" rel="noreferrer">
              <Icon aria-hidden="true" />
              {label}
            </a>
          ))}
        </nav>
      </div>
      <div className="footer-bottom page-width">
        <span>© {new Date().getFullYear()} Jobsy</span>
        <span>Fresh roles, without the noise.</span>
      </div>
    </footer>
  );
}
