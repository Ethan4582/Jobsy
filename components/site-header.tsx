"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { MenuIcon, BookmarkIcon, PanelRightCloseIcon, ChevronDownIcon } from "lucide-react";
import { GitHubMark, XMark } from "@/components/brand-icons";
import { Button } from "@/components/ui/button";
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

const RESOURCE_LINKS = [
  { href: "/about", label: "About" },
  { href: "/issue", label: "Raise an issue" },
  { href: "/feature-request", label: "Request a feature" },
  { href: "/terms-of-service", label: "Terms of Service" },
];

export function SiteHeader({ navFacets }: { navFacets: NavFacets }) {
  const pathname = usePathname();
  const github = process.env.NEXT_PUBLIC_CREATOR_GITHUB_URL || "https://github.com/Ethan4582/Jobsy";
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
            <Image src="/jobsy-logo.png" width={36} height={36} alt="" /><span>Jobsy</span>
          </Link>

          <NavigationMenu className="desktop-nav" aria-label="Primary">
            <NavigationMenuList>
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
                  {markets.map((market) => (
                    <NavigationMenuLink
                      key={market.value}
                      render={<Link href={`/jobs?country=${encodeURIComponent(market.value)}`} />}
                    >
                      <span>{market.value}</span>
                      {market.count ? <span className="nav-menu-count">{market.count}</span> : null}
                    </NavigationMenuLink>
                  ))}
                </NavigationMenuContent>
              </NavigationMenuItem>
              <NavigationMenuItem>
                <NavigationMenuTrigger>Browse</NavigationMenuTrigger>
                <NavigationMenuContent>
                  {browse.map((category) => (
                    <NavigationMenuLink
                      key={category.value}
                      render={<Link href={`/jobs?category=${encodeURIComponent(category.value)}`} />}
                    >
                      <span>{category.value}</span>
                      {category.count ? <span className="nav-menu-count">{category.count}</span> : null}
                    </NavigationMenuLink>
                  ))}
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
                  {RESOURCE_LINKS.map((link) => (
                    <NavigationMenuLink key={link.href} render={<Link href={link.href} />}>
                      {link.label}
                    </NavigationMenuLink>
                  ))}
                </NavigationMenuContent>
              </NavigationMenuItem>
            </NavigationMenuList>
          </NavigationMenu>

          <div className="header-actions">
            <Button variant="ghost" size="icon" render={<Link href="/bookmarks" aria-label="Bookmarks" />}><BookmarkIcon /></Button>
            <Button variant="ghost" size="icon" render={<a href={github} target="_blank" rel="noreferrer" aria-label="Jobsy on GitHub" />}><GitHubMark /></Button>
            <Button variant="ghost" size="icon" render={<a href={twitter} target="_blank" rel="noreferrer" aria-label="Ashirwad Singh on Twitter" />}><XMark /></Button>
            <Button className="header-cta" render={<Link href="/submit" aria-label="Help us grow: suggest a company" title="Suggest a company" />}>Help us grow</Button>
            <div className="mobile-nav">
              <Sheet>
                <SheetTrigger render={<Button variant="ghost" size="icon" aria-label="Open navigation" />}>
                  <MenuIcon />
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
