import { getCloudflareContext } from "@opennextjs/cloudflare";
import { sql } from "drizzle-orm";
import { database } from "@/lib/db/client";
import { adminLoginLimits } from "@/lib/db/schema";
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
      // Atomic across Worker instances: the upsert only increments while under the limit.
      const row = await database(env.DB).get(sql`INSERT INTO ${adminLoginLimits} (key, attempts, expires_at) VALUES (${key}, 1, ${now + windowMs})
        ON CONFLICT(key) DO UPDATE SET attempts = CASE WHEN expires_at <= ${now} THEN 1 ELSE attempts + 1 END,
        expires_at = CASE WHEN expires_at <= ${now} THEN excluded.expires_at ELSE expires_at END
        WHERE expires_at <= ${now} OR attempts < ${limit} RETURNING attempts`);
      if (!row) return false;
    }
  }
  return true;
}
