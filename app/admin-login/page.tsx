import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { sessionCookie, validAdminSession } from "@/lib/admin-session";
import type { Metadata } from "next";
import { adminConfigured, requireAdminAccess } from "@/lib/admin-auth";
import { JobsyMark } from "@/components/jobsy-mark";
import { AdminLoginForm } from "./login-form";
import "../admin.css";
export const metadata: Metadata = { title: "Admin sign in", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";
export default async function AdminLoginPage() {
  await requireAdminAccess();
  const token = (await cookies()).get(sessionCookie)?.value;
  if (adminConfigured() && token && await validAdminSession(token, process.env.ADMIN_SESSION_SECRET!, process.env.ADMIN_PASSWORD!)) redirect("/admin");
  return (
    <main id="main-content" className="admin-login">
      <div>
        <div className="admin-login-card">
          <JobsyMark size={40} />
          <p className="eyebrow">Jobsy · Private workspace</p>
          <h1>Welcome back</h1>
          <p>Sign in to manage your job board.</p>
          <AdminLoginForm />
        </div>
      </div>
    </main>
  );
}
