"use client";

import { usePathname } from "next/navigation";
import { logoutAdmin } from "@/app/admin-login/actions";
import Link from "next/link";
import {
  BarChart3Icon,
  Building2Icon,
  ListChecksIcon,
  LayoutDashboardIcon,
  MessageSquareWarningIcon,
  LightbulbIcon,
  SettingsIcon,
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";

const links = [
  { href: "/admin", label: "Overview", icon: LayoutDashboardIcon },
  { href: "/admin/companies", label: "Companies", icon: Building2Icon },
  { href: "/admin/logs", label: "Review logs", icon: ListChecksIcon },
  { href: "/admin/issues", label: "Issues raised", icon: MessageSquareWarningIcon },
  { href: "/admin/features", label: "Feature requests", icon: LightbulbIcon },
  { href: "/admin/settings", label: "Deployment", icon: SettingsIcon },
  { href: "/admin/analytics", label: "Analytics", icon: BarChart3Icon },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return (
    <SidebarProvider className="admin-workspace">
      <Sidebar collapsible="offcanvas">
        <SidebarHeader>
          <p className="eyebrow">Private workspace</p>
          <SidebarMenuButton size="lg" render={<Link href="/admin" />} className="admin-title">
            Jobsy Admin
          </SidebarMenuButton>
        </SidebarHeader>
        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupLabel>Workspace</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {links.map(({ href, label, icon: Icon }) => (
                  <SidebarMenuItem key={href}>
                    <SidebarMenuButton isActive={href === "/admin" ? pathname === href : pathname.startsWith(href)} render={<Link href={href} aria-current={pathname === href || (href !== "/admin" && pathname.startsWith(href)) ? "page" : undefined} />} tooltip={label}>
                      <Icon aria-hidden="true" />
                      <span>{label}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>
        <SidebarFooter>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton render={<Link href="/" />}>Back to Jobsy</SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
          <p className="admin-session-status">Signed in securely</p>
          <form action={logoutAdmin}><button type="submit" className="admin-signout">Sign out</button></form>
        </SidebarFooter>
      </Sidebar>
      <SidebarInset>
        <header className="admin-mobile-header"><SidebarTrigger /><span>Jobsy Admin</span></header>
        <main id="main-content" className="admin-main">{children}</main>
      </SidebarInset>
    </SidebarProvider>
  );
}
