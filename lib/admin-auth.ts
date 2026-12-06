import "server-only";
import { cache } from "react";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { cookies, headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { sessionCookie, validAdminSession } from "./admin-session";

export function adminConfigured() {
  return (process.env.ADMIN_PASSWORD?.length || 0) >= 16 && (process.env.ADMIN_PASSWORD?.length || 0) <= 256 && (process.env.ADMIN_SESSION_SECRET?.length || 0) >= 32;
}
const jwks = new Map<string, ReturnType<typeof createRemoteJWKSet>>();
export const requireAdminAccess = cache(async function requireAdminAccess() {
  if (process.env.NODE_ENV !== "production") return;
  if (!adminConfigured()) notFound();
  const team = process.env.ADMIN_ACCESS_TEAM_DOMAIN || "";
  const audience = process.env.ADMIN_ACCESS_AUD || "";
  if (!/^[a-z0-9-]+\.cloudflareaccess\.com$/.test(team) || !audience) notFound();
  const requestHeaders = await headers();
  const address = requestHeaders.get("cf-connecting-ip");
  const { env } = await getCloudflareContext({ async: true });
  if (!address || !env.ADMIN_REQUEST_LIMITER || !(await env.ADMIN_REQUEST_LIMITER.limit({ key: `admin:${address}` })).success) notFound();
  const token = requestHeaders.get("cf-access-jwt-assertion");
  if (!token) notFound();
  try {
    const issuer = `https://${team}`;
    let keys = jwks.get(issuer);
    if (!keys) { keys = createRemoteJWKSet(new URL(`${issuer}/cdn-cgi/access/certs`)); jwks.set(issuer, keys); }
    await jwtVerify(token, keys, { issuer, audience, algorithms: ["RS256"] });
  } catch { notFound(); }
});
export const requireAdmin = cache(async function requireAdmin() {
  await requireAdminAccess();
  const token = (await cookies()).get(sessionCookie)?.value;
  if (!token || !await validAdminSession(token, process.env.ADMIN_SESSION_SECRET!, process.env.ADMIN_PASSWORD!)) redirect("/admin-login");
});
