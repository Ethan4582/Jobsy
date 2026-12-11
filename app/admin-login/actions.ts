"use server";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { adminConfigured, requireAdminAccess } from "@/lib/admin-auth";
import { consumeLoginAttempt } from "@/lib/admin-rate-limit";
import { createAdminSession, equalPassword, sessionCookie, sessionLifetime } from "@/lib/admin-session";

export async function loginAdmin(_state: string, form: FormData): Promise<string> {
  await requireAdminAccess();
  if (!adminConfigured()) {
    // Locally, say exactly what is missing; in production stay vague.
    return process.env.NODE_ENV === "production"
      ? "Sign-in is temporarily unavailable. Please try again later."
      : "Admin sign-in is not configured. Set ADMIN_PASSWORD (16–256 characters) and ADMIN_SESSION_SECRET (32+ characters) in .env.local.";
  }
  try {
    const requestHeaders = await headers();
    const address = process.env.NODE_ENV === "production" ? requestHeaders.get("cf-connecting-ip") : "local";
    if (!address || !await consumeLoginAttempt(address)) return "Too many attempts. Try again in 15 minutes.";
    const password = form.get("password");
    if (typeof password !== "string" || password.length > 256 || !await equalPassword(password, process.env.ADMIN_PASSWORD!)) return "Unable to sign in. Check your password.";
    const token = await createAdminSession(process.env.ADMIN_SESSION_SECRET!, process.env.ADMIN_PASSWORD!);
    (await cookies()).set(sessionCookie, token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict", path: "/", maxAge: sessionLifetime });
  } catch { return "Sign-in is temporarily unavailable. Please try again later."; }
  redirect("/admin");
}
export async function logoutAdmin() {
  (await cookies()).delete(sessionCookie);
  redirect("/admin-login");
}
