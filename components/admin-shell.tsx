import Link from "next/link";
import {
  BarChart3Icon,
  Building2Icon,
  ListChecksIcon,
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
  { href: "/admin/companies", label: "Companies", icon: Building2Icon },
  { href: "/admin/logs", label: "Review logs", icon: ListChecksIcon },
  { href: "/admin/analytics", label: "Analytics", icon: BarChart3Icon },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  return (
    <SidebarProvider>
      <Sidebar collapsible="offcanvas">
        <SidebarHeader>
          <p className="eyebrow">Local workspace</p>
          <SidebarMenuButton size="lg" render={<Link href="/admin/companies" />} className="admin-title">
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
                    <SidebarMenuButton render={<Link href={href} />} tooltip={label}>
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
        </SidebarFooter>
      </Sidebar>
      <SidebarInset>
        <header className="admin-mobile-header"><SidebarTrigger /><span>Jobsy Admin</span></header>
        <main id="main-content" className="admin-main">{children}</main>
      </SidebarInset>
    </SidebarProvider>
  );
}
