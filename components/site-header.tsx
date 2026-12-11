"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowRightIcon, BookmarkIcon, BrainCircuitIcon, BriefcaseBusinessIcon, BugIcon, ChevronDownIcon, CloudIcon, CodeIcon, DatabaseIcon,
  FlagIcon, InfinityIcon, InfoIcon, LayersIcon, LayoutTemplateIcon, LightbulbIcon, MenuIcon, PanelRightCloseIcon, PuzzleIcon, ScrollTextIcon,
  ServerIcon, ShieldCheckIcon, SmartphoneIcon, UsersIcon, type LucideIcon,
} from "lucide-react";
import { XMark } from "@/components/brand-icons";
import { Button } from "@/components/ui/button";
import { JobsyWordmark } from "@/components/jobsy-mark";
import { ThemeToggle } from "@/components/theme-toggle";
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
} from "@/components/ui/navigation-menu";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import type { NavFacets } from "@/lib/jobs/repository";
import { countryCode } from "@/lib/jobs/presentation";

const RESOURCE_LINKS: Array<{ href: string; label: string; hint: string; icon: LucideIcon }> = [
  { href: "/about", label: "About", hint: "How Jobsy finds roles", icon: InfoIcon },
  { href: "/issue", label: "Raise an issue", hint: "Flag an expired or broken listing", icon: FlagIcon },
  { href: "/feature-request", label: "Request a feature", hint: "Tell us what to build next", icon: LightbulbIcon },
  { href: "/terms-of-service", label: "Terms of Service", hint: "The fine print", icon: ScrollTextIcon },
];

const CATEGORY_ICONS: Record<string, LucideIcon> = {
  "Software Engineering": CodeIcon,
  Backend: ServerIcon,
  Frontend: LayoutTemplateIcon,
  "Full stack": LayersIcon,
  Mobile: SmartphoneIcon,
  "AI / ML": BrainCircuitIcon,
  Data: DatabaseIcon,
  "Platform / Infra": CloudIcon,
  "DevOps / SRE": InfinityIcon,
  "QA / SDET": BugIcon,
  Security: ShieldCheckIcon,
  "Engineering Management": UsersIcon,
  Solutions: PuzzleIcon,
};

function MenuPanel({ title, children, footer }: { title: string; children: React.ReactNode; footer?: { href: string; label: string } }) {
  return (
    <div className="nav-panel">
      <p className="nav-panel-title">{title}</p>
      <div className="nav-panel-items">{children}</div>
      {footer ? (
        <NavigationMenuLink className="nav-panel-footer" render={<Link href={footer.href} />}>
          {footer.label}<ArrowRightIcon aria-hidden="true" />
        </NavigationMenuLink>
      ) : null}
    </div>
  );
}

export function SiteHeader({ navFacets }: { navFacets: NavFacets }) {
  const pathname = usePathname();
  const twitter = process.env.NEXT_PUBLIC_CREATOR_TWITTER_URL || "https://x.com/ashirwadsingh_";
  const markets = navFacets.countries.length
    ? navFacets.countries
    : [{ value: "India", count: 0 }];
  const browse = navFacets.categories.length
    ? navFacets.categories
    : [{ value: "Backend", count: 0 }];

  return (
    <>
      <a href="#main-content" className="skip-link">Skip to content</a>
      <header className="site-header">
        <div className="site-header-inner page-width">
          <Link href="/" className="brand" aria-label="Jobsy home">
            <JobsyWordmark size={32} />
          </Link>

          <NavigationMenu className="desktop-nav" aria-label="Primary">
            <NavigationMenuList className="nav-rail">
              <NavigationMenuItem>
                <NavigationMenuLink render={<Link href="/jobs" />} data-active={pathname === "/jobs"}>
                  Jobs
                </NavigationMenuLink>
              </NavigationMenuItem>
              <NavigationMenuItem>
                <NavigationMenuLink render={<Link href="/jobs?locationType=Remote" />}>
                  Remote
                </NavigationMenuLink>
              </NavigationMenuItem>
              <NavigationMenuItem>
                <NavigationMenuTrigger>Markets</NavigationMenuTrigger>
                <NavigationMenuContent>
                  <MenuPanel title="Hiring markets" footer={{ href: "/jobs?locationType=Remote", label: "Remote roles" }}>
                    {markets.map((market) => (
                      <NavigationMenuLink key={market.value} className="nav-panel-item" render={<Link href={`/jobs?country=${encodeURIComponent(market.value)}`} />}>
                        <span className="nav-panel-code" aria-hidden="true">{countryCode(market.value)}</span>
                        <span className="nav-panel-label">{market.value}</span>
                        {market.count ? <span className="nav-menu-count">{market.count}</span> : null}
                      </NavigationMenuLink>
                    ))}
                  </MenuPanel>
                </NavigationMenuContent>
              </NavigationMenuItem>
              <NavigationMenuItem>
                <NavigationMenuTrigger>Browse</NavigationMenuTrigger>
                <NavigationMenuContent>
                  <MenuPanel title="Browse by role" footer={{ href: "/jobs", label: "All open roles" }}>
                    {browse.map((category) => {
                      const Icon = CATEGORY_ICONS[category.value] || BriefcaseBusinessIcon;
                      return (
                        <NavigationMenuLink key={category.value} className="nav-panel-item" render={<Link href={`/jobs?category=${encodeURIComponent(category.value)}`} />}>
                          <span className="nav-panel-icon" aria-hidden="true"><Icon /></span>
                          <span className="nav-panel-label">{category.value}</span>
                          {category.count ? <span className="nav-menu-count">{category.count}</span> : null}
                        </NavigationMenuLink>
                      );
                    })}
                  </MenuPanel>
                </NavigationMenuContent>
              </NavigationMenuItem>
              <NavigationMenuItem>
                <NavigationMenuLink render={<Link href="/companies" />} data-active={pathname.startsWith("/companies")}>
                  Companies
                </NavigationMenuLink>
              </NavigationMenuItem>
              <NavigationMenuItem>
                <NavigationMenuTrigger>Resources</NavigationMenuTrigger>
                <NavigationMenuContent>
                  <MenuPanel title="Resources">
                    {RESOURCE_LINKS.map(({ href, label, hint, icon: Icon }) => (
                      <NavigationMenuLink key={href} className="nav-panel-item nav-panel-item-rich" render={<Link href={href} />}>
                        <span className="nav-panel-icon" aria-hidden="true"><Icon /></span>
                        <span className="nav-panel-label">{label}<small>{hint}</small></span>
                      </NavigationMenuLink>
                    ))}
                  </MenuPanel>
                </NavigationMenuContent>
              </NavigationMenuItem>
            </NavigationMenuList>
          </NavigationMenu>

          <div className="header-actions">
            <Link href="/bookmarks" className="header-icon" aria-label="Bookmarks" title="Bookmarks" data-active={pathname === "/bookmarks" || undefined}>
              <BookmarkIcon aria-hidden="true" />
            </Link>
            <a href={twitter} target="_blank" rel="noreferrer" className="header-icon" aria-label="Jobsy on X" title="Jobsy on X">
              <XMark aria-hidden="true" />
            </a>
            <ThemeToggle className="header-icon" />
            <span className="header-divider" aria-hidden="true" />
            <Button className="header-cta" render={<Link href="/submit" aria-label="Help us grow: suggest a company" title="Suggest a company" />}>Help us grow</Button>
            <div className="mobile-nav">
              <Sheet>
                <SheetTrigger render={<button type="button" className="header-icon" aria-label="Open navigation" />}>
                  <MenuIcon aria-hidden="true" />
                </SheetTrigger>
                <SheetContent side="right" className="mobile-navigation-drawer" showCloseButton={false} data-lenis-prevent>
                  <SheetHeader>
                    <SheetTitle>Jobsy</SheetTitle>
                    <SheetClose render={<Button variant="ghost" size="icon" aria-label="Close navigation" />}><PanelRightCloseIcon aria-hidden="true" /></SheetClose>
                  </SheetHeader>
                  <nav className="mobile-sheet-nav" aria-label="Mobile">
                    {[
                      { href: "/jobs", label: "Jobs" },
                      { href: "/bookmarks", label: "Bookmarks" },
                      { href: "/jobs?locationType=Remote", label: "Remote" },
                      { href: "/companies", label: "Companies" },
                      { href: "/submit", label: "Suggest a company" },
                    ].map((item) => (
                      <SheetClose key={item.label} render={<Link href={item.href} />}>
                        {item.label}
                      </SheetClose>
                    ))}
                    <details className="mobile-nav-group"><summary>Resources<ChevronDownIcon aria-hidden="true" /></summary><div>{RESOURCE_LINKS.map(item => <SheetClose key={item.href} render={<Link href={item.href} />}>{item.label}</SheetClose>)}</div></details>
                    <details className="mobile-nav-group"><summary>Markets<ChevronDownIcon aria-hidden="true" /></summary><div>{markets.map(market => <SheetClose key={market.value} render={<Link href={`/jobs?country=${encodeURIComponent(market.value)}`} />}>{market.value}<span className="nav-menu-count">{market.count}</span></SheetClose>)}</div></details>
                    <details className="mobile-nav-group"><summary>Categories<ChevronDownIcon aria-hidden="true" /></summary><div>{browse.map(category => <SheetClose key={category.value} render={<Link href={`/jobs?category=${encodeURIComponent(category.value)}`} />}>{category.value}<span className="nav-menu-count">{category.count}</span></SheetClose>)}</div></details>
                    <SheetClose render={<a href={twitter} target="_blank" rel="noreferrer" />}>Follow on X</SheetClose>
                  </nav>
                </SheetContent>
              </Sheet>
            </div>
          </div>
        </div>
      </header>
    </>
  );
}
