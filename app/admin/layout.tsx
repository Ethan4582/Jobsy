import { notFound } from "next/navigation";
import { AdminShell } from "@/components/admin-shell";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  if (process.env.NODE_ENV !== "development") notFound();
  return <AdminShell>{children}</AdminShell>;
}
