import Link from "next/link";
import { GitHubMark, LinkedInMark, XMark } from "@/components/brand-icons";
import { FooterScene } from "@/components/footer-scene";
import { JobsyWordmark } from "@/components/jobsy-mark";
import { companyPath } from "@/lib/jobs/presentation";
import type { FooterData } from "@/lib/jobs/repository";

type FooterLink = { href: string; label: string; count?: number; fresh?: boolean };

const RESOURCES: FooterLink[] = [
  { href: "/about", label: "About Jobsy" },
  { href: "/submit", label: "Help us grow" },
  { href: "/issue", label: "Raise an issue" },
  { href: "/feature-request", label: "Request a feature" },
  { href: "/bookmarks", label: "Your bookmarks" },
  { href: "/terms-of-service", label: "Terms of Service" },
  { href: "/sitemap.xml", label: "Sitemap" },
];

function relative(minutes: number | null): string {
  if (minutes === null) return "not yet";
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  return `${days} ${days === 1 ? "day" : "days"} ago`;
}

function plural(count: number, word: string, many = `${word}s`) {
  return `${count.toLocaleString("en")} ${count === 1 ? word : many}`;
}

function Column({ title, links }: { title: string; links: FooterLink[] }) {
  if (!links.length) return null;
  return (
    <nav className="footer-col" aria-label={title}>
      <h2>{title}</h2>
      <ul>
        {links.map((link) => (
          <li key={link.href + link.label}>
            {link.href === "/sitemap.xml" ? <a href={link.href}>{link.label}</a> : <Link href={link.href}>{link.label}</Link>}
            {link.fresh ? <span className="footer-new">New</span> : null}
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function SiteFooter({ data }: { data: FooterData }) {
  const github = process.env.NEXT_PUBLIC_CREATOR_GITHUB_URL || "https://github.com/Ethan4582/Jobsy";
  const linkedin = process.env.NEXT_PUBLIC_CREATOR_LINKEDIN_URL;
  const twitter = process.env.NEXT_PUBLIC_CREATOR_TWITTER_URL || "https://x.com/ashirwadsingh_";
  const socials = [
    { href: twitter, label: "Jobsy on X", Icon: XMark },
    { href: github, label: "Jobsy on GitHub", Icon: GitHubMark },
    linkedin ? { href: linkedin, label: "Jobsy on LinkedIn", Icon: LinkedInMark } : null,
  ].filter((item): item is { href: string; label: string; Icon: typeof XMark } => Boolean(item));
  const fresh = new Set(data.fresh);
  const workplaceCount = (value: string) => data.workplaces.find((row) => row.value === value)?.count || 0;

  const jobs: FooterLink[] = [
    { href: "/jobs", label: "All jobs" },
    { href: "/jobs?date=1", label: "Posted today", fresh: data.newToday > 0 },
    { href: "/jobs?date=7", label: "This week" },
    ...(["Remote", "Hybrid", "On-site"] as const).filter((value) => workplaceCount(value) > 0).map((value) => ({ href: `/jobs?locationType=${encodeURIComponent(value)}`, label: `${value} jobs` })),
    { href: "/jobs?employmentType=Full-time", label: "Full-time" },
    { href: "/jobs?employmentType=Internship", label: "Internships" },
  ];
  const roles = data.categories.map((row) => ({ href: `/jobs?category=${encodeURIComponent(row.value)}`, label: row.value, fresh: fresh.has(row.value) }));
  const markets = data.countries.map((row) => ({ href: `/jobs?country=${encodeURIComponent(row.value)}`, label: `Jobs in ${row.value}` }));
  const companies = [
    ...data.companies.map((company) => ({ href: companyPath(company.slug), label: company.name, fresh: fresh.has(company.slug) })),
    { href: "/companies", label: "All companies" },
  ];

  const status = data.scanAgeMinutes === null
    ? { tone: "idle", label: "Waiting for the first scan" }
    : data.scanAgeMinutes < 36 * 60
      ? { tone: "live", label: "All sources live" }
      : { tone: "stale", label: "Sources refreshing" };
  const caption = data.newToday
    ? `${plural(data.newToday, "new role")} landed today`
    : data.newThisWeek
      ? `${plural(data.newThisWeek, "new role")} this week`
      : "Fresh roles, straight from the source";
  const detail = `${plural(data.openRoles, "open role")} · ${plural(data.hiringCompanies, "company", "companies")} hiring · scanned ${relative(data.scanAgeMinutes)}`;

  return (
    <footer className="site-footer">
      <div className="footer-top page-width">
        <div className="footer-brand">
          <Link href="/" className="brand" aria-label="Jobsy home"><JobsyWordmark size={30} /></Link>
          <p>Real jobs, straight from company career pages. Free, no signup.</p>
          <Link href="/jobs" className="footer-live">
            <span className="footer-dot" data-tone={status.tone} aria-hidden="true" />
            <strong className="mono">{data.openRoles.toLocaleString("en")}</strong> open roles right now
          </Link>
        </div>
        <Column title="Jobs" links={jobs} />
        <Column title="Roles" links={roles} />
        <Column title="Markets" links={markets} />
        <Column title="Companies" links={companies} />
        <Column title="Resources" links={RESOURCES} />
      </div>

      <div className="footer-bar page-width">
        <div className="footer-follow">
          <span>Follow us</span>
          {socials.map(({ href, label, Icon }) => (
            <a key={label} href={href} target="_blank" rel="noreferrer" aria-label={label} title={label}><Icon aria-hidden="true" /></a>
          ))}
        </div>
        <p className="footer-status"><span className="footer-dot" data-tone={status.tone} aria-hidden="true" />{status.label}<span className="footer-muted">· synced {relative(data.scanAgeMinutes)}</span></p>
        <p className="footer-count"><strong className="mono">{data.openRoles.toLocaleString("en")}</strong> open roles from <strong className="mono">{data.hiringCompanies}</strong> companies</p>
        <p className="footer-copy">© {new Date().getFullYear()} Jobsy</p>
      </div>

      <FooterScene caption={caption} detail={detail} />
    </footer>
  );
}
