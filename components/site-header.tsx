"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AtSignIcon, BriefcaseBusinessIcon, Code2Icon, NetworkIcon, UserRoundIcon, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const creatorLinks = [
  { label: "GitHub", href: process.env.NEXT_PUBLIC_CREATOR_GITHUB_URL, icon: Code2Icon },
  { label: "LinkedIn", href: process.env.NEXT_PUBLIC_CREATOR_LINKEDIN_URL, icon: NetworkIcon },
  { label: "X / Twitter", href: process.env.NEXT_PUBLIC_CREATOR_TWITTER_URL, icon: AtSignIcon },
].filter((item): item is { label: string; href: string; icon: LucideIcon } => Boolean(item.href));

export function SiteHeader() {
  const pathname = usePathname();
  return (
    <header className="border-b bg-background">
      <div className="mx-auto flex min-h-16 max-w-6xl items-center gap-4 px-4 sm:px-6">
        <Link href="/" className="flex shrink-0 items-center gap-2 whitespace-nowrap font-display text-lg font-bold tracking-tight">
          <BriefcaseBusinessIcon aria-hidden="true" className="text-primary" />
          Jobsy
        </Link>
        <nav aria-label="Primary" className="ml-auto flex items-center gap-1">
          <Button variant={pathname.startsWith("/jobs") ? "secondary" : "ghost"} render={<Link href="/jobs" aria-current={pathname.startsWith("/jobs") ? "page" : undefined} />}>Jobs</Button>
          <Button variant={pathname.startsWith("/companies") ? "secondary" : "ghost"} render={<Link href="/companies" aria-current={pathname.startsWith("/companies") ? "page" : undefined} />}>Companies</Button>
          {creatorLinks.length > 0 ? <DropdownMenu>
            <DropdownMenuTrigger render={<Button variant="outline" size="icon" aria-label="Creator links" />}>
              <UserRoundIcon />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuLabel>Built by Ashirwad</DropdownMenuLabel>
              <DropdownMenuGroup>
                {creatorLinks.length > 0 ? (
                  creatorLinks.map(({ label, href, icon: Icon }) => (
                    <DropdownMenuItem key={label} render={<a href={href} target="_blank" rel="noreferrer" />}>
                      <Icon />
                      {label}
                    </DropdownMenuItem>
                  ))
                ) : (
                  <DropdownMenuItem disabled>Add links in .env.local</DropdownMenuItem>
                )}
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu> : null}
        </nav>
      </div>
    </header>
  );
}
