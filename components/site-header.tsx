"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BriefcaseBusinessIcon, MenuIcon } from "lucide-react";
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
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

const companyLinks = [
  { href: "/companies", label: "All companies" },
  { href: "/jobs?locationType=Remote", label: "Remote roles" },
  { href: "/jobs?country=India", label: "Roles in India" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const github = process.env.NEXT_PUBLIC_CREATOR_GITHUB_URL || "https://github.com/Ethan4582/Jobsy";
  const twitter = process.env.NEXT_PUBLIC_CREATOR_TWITTER_URL || "https://x.com/ashirwadsingh_";
  return <>
    <a href="#main-content" className="skip-link">Skip to content</a>
    <header className="site-header"><div className="site-header-inner page-width">
      <Link href="/" className="brand" aria-label="Jobsy home"><span className="brand-symbol"><BriefcaseBusinessIcon /></span>Jobsy</Link>
      <NavigationMenu className="desktop-nav" aria-label="Primary">
        <NavigationMenuList>
          <NavigationMenuItem>
            <NavigationMenuLink render={<Link href="/about" />} data-active={pathname === "/about"}>About</NavigationMenuLink>
          </NavigationMenuItem>
          <NavigationMenuItem>
            <NavigationMenuTrigger>Companies</NavigationMenuTrigger>
            <NavigationMenuContent>
              {companyLinks.map((link) => (
                <NavigationMenuLink key={link.href} render={<Link href={link.href} />}>
                  {link.label}
                </NavigationMenuLink>
              ))}
            </NavigationMenuContent>
          </NavigationMenuItem>
          <NavigationMenuItem>
            <NavigationMenuLink render={<Link href="/jobs" />} data-active={pathname.startsWith("/jobs")}>Jobs</NavigationMenuLink>
          </NavigationMenuItem>
          {process.env.NODE_ENV === "development" ? (
            <NavigationMenuItem>
              <NavigationMenuLink render={<Link href="/admin/companies" />} data-active={pathname.startsWith("/admin")}>Admin</NavigationMenuLink>
            </NavigationMenuItem>
          ) : null}
        </NavigationMenuList>
      </NavigationMenu>
      <div className="header-actions">
        <Button variant="ghost" size="icon" render={<a href={twitter} target="_blank" rel="noreferrer" aria-label="Ashirwad Singh on X" />}><XMark /></Button>
        <Button variant="ghost" size="icon" render={<a href={github} target="_blank" rel="noreferrer" aria-label="Jobsy on GitHub" />}><GitHubMark /></Button>
        <div className="mobile-nav">
          <Sheet>
            <SheetTrigger render={<Button variant="ghost" size="icon" aria-label="Open navigation" />}>
              <MenuIcon />
            </SheetTrigger>
            <SheetContent side="right">
              <SheetHeader>
                <SheetTitle>Jobsy navigation</SheetTitle>
                <SheetDescription>Browse jobs and company profiles.</SheetDescription>
              </SheetHeader>
              <NavigationMenu className="w-full max-w-none" orientation="vertical">
                <NavigationMenuList className="w-full flex-col items-stretch">
                  {[{ href: "/about", label: "About" }, { href: "/companies", label: "Companies" }, { href: "/jobs", label: "Jobs" }].map((item) => (
                    <NavigationMenuItem key={item.href}>
                      <SheetClose render={<NavigationMenuLink render={<Link href={item.href} />} />}>{item.label}</SheetClose>
                    </NavigationMenuItem>
                  ))}
                  {process.env.NODE_ENV === "development" ? (
                    <NavigationMenuItem>
                      <SheetClose render={<NavigationMenuLink render={<Link href="/admin/companies" />} />}>Admin</SheetClose>
                    </NavigationMenuItem>
                  ) : null}
                </NavigationMenuList>
              </NavigationMenu>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </div></header>
  </>;
}
