"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3Icon, Building2Icon, BriefcaseBusinessIcon, ChevronRightIcon, FileDownIcon, FlagIcon, HistoryIcon,
  LayoutDashboardIcon, LightbulbIcon, ListChecksIcon, LogOutIcon, SearchIcon, SendIcon, ServerCogIcon, SquareArrowOutUpRightIcon,
} from "lucide-react";
import { logoutAdmin } from "@/app/admin-login/actions";
import { JobsyMark } from "@/components/jobsy-mark";
import { ThemeToggle } from "@/components/theme-toggle";
import {
  Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupContent, SidebarGroupLabel, SidebarHeader,
  SidebarInset, SidebarMenu, SidebarMenuBadge, SidebarMenuButton, SidebarMenuItem, SidebarProvider, SidebarTrigger,
} from "@/components/ui/sidebar";
import type { InboxCounts } from "@/lib/admin/feedback";

type NavLink = { href: string; label: string; icon: React.ComponentType<{ "aria-hidden"?: boolean }>; badge?: keyof InboxCounts };

const groups: Array<{ label: string; links: NavLink[] }> = [
  { label: "Main menu", links: [
    { href: "/admin", label: "Overview", icon: LayoutDashboardIcon },
    { href: "/admin/analytics", label: "Analytics", icon: BarChart3Icon },
    { href: "/admin/reports", label: "Reports & exports", icon: FileDownIcon },
  ] },
  { label: "Content", links: [
    { href: "/admin/jobs", label: "Jobs", icon: BriefcaseBusinessIcon },
    { href: "/admin/companies", label: "Companies", icon: Building2Icon },
    { href: "/admin/edits", label: "Edit history", icon: HistoryIcon },
  ] },
  { label: "Inbox", links: [
    { href: "/admin/issues", label: "Flags & reports", icon: FlagIcon, badge: "issues" },
    { href: "/admin/submissions", label: "Company suggestions", icon: SendIcon, badge: "submissions" },
    { href: "/admin/features", label: "Feature requests", icon: LightbulbIcon, badge: "features" },
  ] },
  { label: "System", links: [
    { href: "/admin/logs", label: "Scan logs", icon: ListChecksIcon },
    { href: "/admin/settings", label: "Deployment", icon: ServerCogIcon },
  ] },
];

const allLinks = groups.flatMap((group) => group.links);

function isActive(pathname: string, href: string) {
  return href === "/admin" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
}

export function AdminShell({ children, counts }: { children: React.ReactNode; counts: InboxCounts }) {
  const pathname = usePathname();
  const section = allLinks.find((link) => isActive(pathname, link.href));
  const isDetail = section && pathname !== section.href;

  return (
    <SidebarProvider className="adm-workspace">
      <Sidebar collapsible="offcanvas" className="adm-sidebar">
        <SidebarHeader>
          <Link href="/admin" className="adm-workspace-switch">
            <JobsyMark size={34} />
            <span><small>Private workspace</small><strong>Jobsy Admin</strong></span>
          </Link>
        </SidebarHeader>
        <SidebarContent>
          {groups.map((group) => (
            <SidebarGroup key={group.label}>
              <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {group.links.map(({ href, label, icon: Icon, badge }) => {
                    const active = isActive(pathname, href);
                    const count = badge ? counts[badge] : 0;
                    return (
                      <SidebarMenuItem key={href}>
                        <SidebarMenuButton isActive={active} tooltip={label} render={<Link href={href} aria-current={active ? "page" : undefined} />}>
                          <Icon aria-hidden />
                          <span>{label}</span>
                        </SidebarMenuButton>
                        {count ? <SidebarMenuBadge className="adm-nav-badge">{count}</SidebarMenuBadge> : null}
                      </SidebarMenuItem>
                    );
                  })}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          ))}
        </SidebarContent>
        <SidebarFooter>
          <div className="adm-user-card">
            <span className="adm-avatar" aria-hidden="true">A</span>
            <span className="adm-user-meta"><strong>Admin</strong><small>Signed in securely</small></span>
            <form action={logoutAdmin}>
              <button type="submit" className="adm-icon-button" aria-label="Sign out" title="Sign out"><LogOutIcon aria-hidden="true" /></button>
            </form>
          </div>
        </SidebarFooter>
      </Sidebar>
      <SidebarInset className="adm-inset">
        <header className="adm-topbar">
          <SidebarTrigger className="adm-sidebar-trigger" />
          <nav className="adm-breadcrumbs" aria-label="Breadcrumb">
            <Link href="/admin">Admin</Link>
            {section && section.href !== "/admin" ? (
              <>
                <ChevronRightIcon aria-hidden="true" />
                {isDetail ? <Link href={section.href}>{section.label}</Link> : <span aria-current="page">{section.label}</span>}
              </>
            ) : null}
            {isDetail ? <><ChevronRightIcon aria-hidden="true" /><span aria-current="page">Edit</span></> : null}
            {pathname === "/admin" ? <><ChevronRightIcon aria-hidden="true" /><span aria-current="page">Overview</span></> : null}
          </nav>
          <form action="/admin/jobs" className="adm-topbar-search" role="search">
            <SearchIcon aria-hidden="true" />
            <input name="q" type="search" placeholder="Search jobs or companies…" aria-label="Search jobs or companies" />
          </form>
          <div className="adm-topbar-actions">
            <ThemeToggle className="adm-icon-button" />
            <Link href="/" className="adm-icon-button" aria-label="View public site" title="View public site"><SquareArrowOutUpRightIcon aria-hidden="true" /></Link>
          </div>
        </header>
        <div id="main-content" className="adm-main">{children}</div>
      </SidebarInset>
    </SidebarProvider>
  );
}
