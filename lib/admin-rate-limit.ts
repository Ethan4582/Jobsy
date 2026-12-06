import { getCloudflareContext } from "@opennextjs/cloudflare";
const local = new Map<string, { count: number; expires: number }>();
const windowMs = 15 * 60 * 1000;
/** D1's conditional UPSERT counts attempts atomically across Worker instances. */
export async function consumeLoginAttempt(address: string): Promise<boolean> {
  const now = Date.now();
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(address));
  const hash = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
  for (const [key, limit] of [[`login:${hash}`, 5], ["login:global", 50]] as const) {
    if (process.env.NODE_ENV !== "production") {
      for (const [entryKey, entry] of local) if (entry.expires <= now) local.delete(entryKey);
      const row = local.get(key) || { count: 0, expires: now + windowMs };
      if (row.count >= limit) return false;
      row.count++; local.set(key, row);
    } else {
      const { env } = await getCloudflareContext({ async: true });
      const row = await env.DB.prepare(`INSERT INTO admin_login_limits (key, attempts, expires_at) VALUES (?, 1, ?)
        ON CONFLICT(key) DO UPDATE SET attempts = CASE WHEN expires_at <= ? THEN 1 ELSE attempts + 1 END,
        expires_at = CASE WHEN expires_at <= ? THEN excluded.expires_at ELSE expires_at END
        WHERE expires_at <= ? OR attempts < ? RETURNING attempts`)
        .bind(key, now + windowMs, now, now, now, limit).first();
      if (!row) return false;
    }
  }
  return true;
}
