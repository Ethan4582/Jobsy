import { headers } from "next/headers";
/** The production address comes only from Cloudflare's trusted ingress header. */
export async function reporterHash() {
  const h = await headers();
  const address = process.env.NODE_ENV === "production" ? h.get("cf-connecting-ip") : "local";
  if (!address) throw new Error("Submission unavailable.");
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`jobsy-feedback:${address}`));
  return Array.from(new Uint8Array(bytes), byte => byte.toString(16).padStart(2, "0")).join("");
}
export async function verifyFeedbackChallenge(form: FormData) {
  if (process.env.NODE_ENV !== "production") return;
  const token = form.get("cf-turnstile-response");
  if (!process.env.TURNSTILE_SECRET_KEY || typeof token !== "string" || !token || token.length > 2048) throw new Error("Please complete the security check.");
  const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body: new URLSearchParams({ secret: process.env.TURNSTILE_SECRET_KEY, response: token }), signal: AbortSignal.timeout(8000) });
  const result = await response.json() as { success?: boolean; hostname?: string; action?: string };
  const hostname = new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost").hostname;
  if (!response.ok || !result.success || result.hostname !== hostname || result.action !== "feedback") throw new Error("Please complete the security check.");
}
