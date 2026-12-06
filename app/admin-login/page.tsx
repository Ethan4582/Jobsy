import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { sessionCookie, validAdminSession } from "@/lib/admin-session";
import type { Metadata } from "next";
import { adminConfigured, requireAdminAccess } from "@/lib/admin-auth";
import { AdminLoginForm } from "./login-form";
export const metadata: Metadata = { title: "Admin sign in", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";
export default async function AdminLoginPage() {
  await requireAdminAccess();
  const token = (await cookies()).get(sessionCookie)?.value;
  if (adminConfigured() && token && await validAdminSession(token, process.env.ADMIN_SESSION_SECRET!, process.env.ADMIN_PASSWORD!)) redirect("/admin");
  return <main id="main-content" className="admin-login"><div><p className="eyebrow">Jobsy · Private workspace</p><h1>Welcome back</h1><p>Sign in to manage your job board.</p>{!adminConfigured() ? <p className="admin-setup-note" role="status">Set <code>ADMIN_PASSWORD</code> (16–256 characters) and <code>ADMIN_SESSION_SECRET</code> (at least 32 characters) in <code>.env.local</code>, then restart the development server. Sign-in stays locked until these are configured.</p> : null}<AdminLoginForm /></div></main>;
}
