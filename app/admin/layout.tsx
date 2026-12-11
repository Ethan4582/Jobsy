import type { Metadata } from "next";
import { requireAdmin } from "@/lib/admin-auth";
import { AdminShell } from "@/components/admin-shell";
import { getInboxCounts } from "@/lib/admin/feedback";
import "../admin.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: { default: "Admin", template: "%s · Jobsy Admin" }, robots: { index: false, follow: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  const counts = await getInboxCounts().catch((error) => {
    console.error("Inbox counts unavailable", error);
    return { issues: 0, features: 0, submissions: 0 };
  });
  return <AdminShell counts={counts}>{children}</AdminShell>;
}
